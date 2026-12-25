"use client";

import { useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import POSTLogo from "./POSTLogo";
import styles from "./Entree.module.css";

export type Choix = "agence" | "prod";

/** visuels qui défilent derrière l'entrée Agence */
const IMAGES = [
  "/intro/02-mag.webp",
  "/intro/01-imlead.webp",
  "/intro/04-banbiom.webp",
  "/intro/05-astarte.webp",
  "/intro/07-spoon.webp",
  "/intro/06-marpharmal.webp",
];
/** film en boucle derrière l'entrée Production */
const FILM = "/travaux/fennec-coffee-roasters/17-application-film-aures-nuit.mp4";
const FILM_POSTER = "/travaux/fennec-coffee-roasters/17-application-film-aures-nuit-poster.jpg";

const COTES: { id: Choix; num: string; mot: string; champs: string; mention?: string }[] = [
  { id: "agence", num: "01", mot: "Agence", champs: "Identité · Site · Contenu" },
  {
    id: "prod",
    num: "02",
    mot: "Production",
    champs: "Film · Documentaire · Motion",
    mention: "Agréée CNCA",
  },
];

/**
 * Entrée du site en écran partagé : Agence à gauche, Production à droite.
 * Les deux moitiés se découvrent en sens inverse, les lettres montent ; au
 * survol, la moitié visée s'élargit et s'éclaire ; au clic, elle prend tout
 * l'écran, puis `onChoix` emmène vers le bon côté du site.
 */
export default function Entree({ onChoix }: { onChoix: (c: Choix) => void }) {
  const [survol, setSurvol] = useState<Choix | null>(null);
  const [choix, setChoix] = useState<Choix | null>(null);
  const [image, setImage] = useState(0);

  useEffect(() => {
    const t = window.setInterval(() => setImage((i) => (i + 1) % IMAGES.length), 1600);
    return () => window.clearInterval(t);
  }, []);

  const choisir = (c: Choix) => {
    if (choix) return;
    setChoix(c);
    window.setTimeout(() => onChoix(c), 950);
  };

  // le libellé « Entrer » suit le pointeur dans la moitié survolée
  const suivre = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
  };

  return (
    <div
      className={styles.entree}
      data-survol={choix ? undefined : survol ?? undefined}
      data-choix={choix ?? undefined}
    >
      <span className={styles.ligne} aria-hidden />

      {COTES.map((c) => (
        <button
          key={c.id}
          type="button"
          className={`${styles.cote} ${styles[c.id]}`}
          onMouseEnter={() => setSurvol(c.id)}
          onMouseLeave={() => setSurvol(null)}
          onMouseMove={suivre}
          onFocus={() => setSurvol(c.id)}
          onBlur={() => setSurvol(null)}
          onClick={() => choisir(c.id)}
          aria-label={`Entrer côté ${c.mot}`}
        >
          <span className={styles.fond} aria-hidden>
            {c.id === "agence" ? (
              IMAGES.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" className={i === image ? styles.on : undefined} />
              ))
            ) : (
              <video src={FILM} poster={FILM_POSTER} autoPlay muted loop playsInline />
            )}
          </span>

          <span className={styles.haut}>
            <span className={styles.num}>({c.num})</span>
            {c.mention && <span className={styles.mention}>{c.mention}</span>}
          </span>

          <span className={styles.bas}>
            <span className={styles.mot} aria-hidden>
              {c.mot.split("").map((l, i) => (
                <span key={i} style={{ "--i": i } as CSSProperties}>
                  {l}
                </span>
              ))}
            </span>
            <span className={styles.champs}>{c.champs}</span>
          </span>

          <span className={styles.entrer} aria-hidden>
            Entrer <i>→</i>
          </span>
        </button>
      ))}

      <div className={styles.marque} aria-hidden>
        <POSTLogo className={styles.logo} />
        <span>Choisissez votre entrée</span>
      </div>
    </div>
  );
}
