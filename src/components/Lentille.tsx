"use client";

import { useEffect, useRef } from "react";
import styles from "./Entree.module.css";

/* Fisheye inversé (distorsion en coussinet) : chaque point de l'écran va
   chercher l'image un peu plus près du centre, d'autant plus qu'il en est
   loin. Le centre se pince, les bords s'étirent, comme sur l'intérieur
   d'une sphère. Une grille très fine, déformée avec l'image, rend la
   courbure lisible ; une légère aberration colore les bords. */
const VERT = `
attribute vec2 a;
varying vec2 v;
void main() {
  v = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5);
  gl_Position = vec4(a, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D u_a;
uniform sampler2D u_b;
uniform float u_mix;
uniform float u_k;
uniform vec2 u_centre;
uniform vec2 u_boite;
uniform vec2 u_ta;
uniform vec2 u_tb;

/* point de l'écran -> point source, pour une force k */
vec2 courbe(vec2 uv, float k) {
  vec2 p = (uv - u_centre) * vec2(u_boite.x / u_boite.y, 1.0);
  vec2 coin = 0.5 * vec2(u_boite.x / u_boite.y, 1.0);
  float r2 = dot(p, p) / dot(coin, coin);
  return u_centre + (uv - u_centre) * max(1.0 - k * r2, 0.2);
}

/* object-fit: cover */
vec2 couvre(vec2 uv, vec2 tex) {
  float e = max(u_boite.x / tex.x, u_boite.y / tex.y);
  vec2 part = u_boite / (tex * e);
  return (uv - 0.5) * part + 0.5;
}

vec3 lire(sampler2D t, vec2 tex) {
  return vec3(
    texture2D(t, couvre(courbe(v, u_k * 1.05), tex)).r,
    texture2D(t, couvre(courbe(v, u_k), tex)).g,
    texture2D(t, couvre(courbe(v, u_k * 0.95), tex)).b
  );
}

void main() {
  vec3 c = mix(lire(u_a, u_ta), lire(u_b, u_tb), u_mix);

  vec2 s = courbe(v, u_k);
  vec2 cases = vec2(u_boite.x / u_boite.y, 1.0) * 9.0;
  vec2 g = abs(fract((s - 0.5) * cases) - 0.5);
  vec2 px = cases / u_boite * 1.4;
  float trait = max(
    1.0 - smoothstep(0.0, px.x, 0.5 - g.x),
    1.0 - smoothstep(0.0, px.y, 0.5 - g.y)
  );
  c = mix(c, vec3(0.95), trait * 0.11);

  vec2 d = v - u_centre;
  c *= 1.0 - dot(d, d) * u_k * 1.6;
  gl_FragColor = vec4(c, 1.0);
}`;

type Source = HTMLImageElement | HTMLVideoElement;
type Tex = { tex: WebGLTexture; w: number; h: number };

/** durée du fondu entre deux visuels, en ms */
const FONDU = 900;

/**
 * Canevas WebGL posé sur les médias de son parent (images en fondu, ou film)
 * et qui les redessine à travers une lentille concave. La force suit la
 * cible `force` avec inertie ; le centre suit un peu le pointeur.
 * Sans WebGL, les médias d'origine restent visibles.
 */
export default function Lentille({ force, depart = 0.3 }: { force: number; depart?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cible = useRef(force);
  cible.current = force;

  useEffect(() => {
    const canvas = ref.current;
    const fond = canvas?.parentElement;
    if (!canvas || !fond) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) return;

    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uMix = u("u_mix");
    const uK = u("u_k");
    const uCentre = u("u_centre");
    const uBoite = u("u_boite");
    const uTa = u("u_ta");
    const uTb = u("u_tb");
    gl.uniform1i(u("u_a"), 0);
    gl.uniform1i(u("u_b"), 1);

    const textures = new Map<Source, Tex>();
    const envoyer = (src: Source): Tex | null => {
      const video = src instanceof HTMLVideoElement;
      const w = video ? src.videoWidth : src.naturalWidth;
      const h = video ? src.videoHeight : src.naturalHeight;
      if (!w || !h || (video ? src.readyState < 2 : !src.complete)) return null;
      let t = textures.get(src);
      if (t && !video) return t;
      if (!t) {
        t = { tex: gl.createTexture()!, w, h };
        textures.set(src, t);
        gl.bindTexture(gl.TEXTURE_2D, t.tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
      return t;
    };

    const film = fond.querySelector("video");
    // tant que le film n'a pas d'image, on montre son affiche
    let affiche: HTMLImageElement | null = null;
    if (film?.poster) {
      affiche = new Image();
      affiche.src = film.poster;
    }
    const courant = (): Source | null => {
      if (film) return film.readyState >= 2 ? film : affiche;
      const imgs = fond.querySelectorAll("img");
      return fond.querySelector<HTMLImageElement>("img[data-actif]") ?? imgs[0] ?? null;
    };

    let avant: Source | null = null;
    let apres: Source | null = null;
    let debut = 0;
    let k = depart;
    const centre = { x: 0.5, y: 0.5, cx: 0.5, cy: 0.5 };
    const bouton = fond.closest("button");
    const suivre = (e: MouseEvent) => {
      const r = bouton!.getBoundingClientRect();
      centre.cx = 0.5 + ((e.clientX - r.left) / r.width - 0.5) * 0.3;
      centre.cy = 0.5 + ((e.clientY - r.top) / r.height - 0.5) * 0.3;
    };
    const revenir = () => {
      centre.cx = 0.5;
      centre.cy = 0.5;
    };
    bouton?.addEventListener("mousemove", suivre);
    bouton?.addEventListener("mouseleave", revenir);

    let raf = 0;
    const dessiner = (now: number) => {
      raf = requestAnimationFrame(dessiner);
      const src = courant();
      if (!src) return;
      if (src !== apres && envoyer(src)) {
        avant = apres ?? src;
        apres = src;
        debut = now;
      }
      if (!avant || !apres) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (w < 2 || h < 2) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }

      gl.activeTexture(gl.TEXTURE0);
      const ta = envoyer(avant);
      if (ta) gl.bindTexture(gl.TEXTURE_2D, ta.tex);
      gl.activeTexture(gl.TEXTURE1);
      const tb = envoyer(apres);
      if (tb) gl.bindTexture(gl.TEXTURE_2D, tb.tex);
      if (!ta || !tb) return;

      k += (cible.current - k) * 0.055;
      centre.x += (centre.cx - centre.x) * 0.07;
      centre.y += (centre.cy - centre.y) * 0.07;
      gl.uniform1f(uMix, avant === apres ? 1 : Math.min(1, (now - debut) / FONDU));
      gl.uniform1f(uK, k);
      gl.uniform2f(uCentre, centre.x, centre.y);
      gl.uniform2f(uBoite, w, h);
      gl.uniform2f(uTa, ta.w, ta.h);
      gl.uniform2f(uTb, tb.w, tb.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      fond.dataset.lentille = "";
    };
    raf = requestAnimationFrame(dessiner);

    return () => {
      cancelAnimationFrame(raf);
      bouton?.removeEventListener("mousemove", suivre);
      bouton?.removeEventListener("mouseleave", revenir);
      textures.forEach((t) => gl.deleteTexture(t.tex));
      delete fond.dataset.lentille;
    };
  }, [depart]);

  return <canvas ref={ref} className={styles.lentille} />;
}
