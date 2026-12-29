import fs from "node:fs";
import path from "node:path";
import { Fragment } from "react";
import Link from "next/link";
import localFont from "next/font/local";
import { imageSize } from "image-size";
import Nav from "@/components/Nav";
import POSTLogo from "@/components/POSTLogo";
import JustifiedRow from "@/components/JustifiedRow";
import StickyAside from "@/components/case/StickyAside";
import { NextCase } from "@/components/project";
import caseCss from "@/components/case/Case.module.css";
import { getProject, type Project, type Visual } from "@/lib/projects";
import { typo } from "@/lib/typo";
import Rouleau from "./Rouleau";
import s from "./Wmoura.module.css";

/* Page de la série 7elwa W'moura : la structure des études de cas de post_,
   habillée de l'identité de la série (limitée à cette page). Tout vient du
   ticket de caisse : une encre à la fois, des points et des tirets. */

const titre = localFont({
  src: "../../../../fonts/7elwa-wmoura/Silkscreen-Regular.ttf",
  variable: "--wm-font-titre",
  display: "swap",
  preload: false,
});
const ticket = localFont({
  src: [
    { path: "../../../../fonts/7elwa-wmoura/IBMPlexMono-Regular.ttf", weight: "400" },
    { path: "../../../../fonts/7elwa-wmoura/IBMPlexMono-SemiBold.ttf", weight: "600" },
  ],
  variable: "--wm-font-ticket",
  display: "swap",
  preload: false,
});
const arabe = localFont({
  src: "../../../../fonts/7elwa-wmoura/Amiri-Bold.ttf",
  variable: "--wm-font-arabe",
  display: "swap",
  preload: false,
});

const DIR = "/travaux/7elwa-wmoura";

/** tous les visuels d'un sous-dossier, avec leur ratio réel */
function images(dossier: string): Visual[] {
  const abs = path.join(process.cwd(), "public", "travaux", "7elwa-wmoura", dossier);
  return fs
    .readdirSync(abs)
    .filter((f) => f.endsWith(".webp"))
    .sort()
    .map((f, i) => {
      const { width, height } = imageSize(fs.readFileSync(path.join(abs, f)));
      return {
        n: i + 1,
        slot: "application" as const,
        src: `${DIR}/${dossier}/${f}`,
        isVideo: false,
        ratio: width / height,
      };
    });
}

/** images entières, deux par rangée ; `large` : celles qui prennent la colonne */
function Galerie({ vs, large = [] }: { vs: Visual[]; large?: number[] }) {
  const rangs: Visual[][] = [];
  let pile: Visual[] = [];
  vs.forEach((v, i) => {
    if (large.includes(i)) rangs.push([v]);
    else {
      pile.push(v);
      if (pile.length === 2) {
        rangs.push(pile);
        pile = [];
      }
    }
  });
  if (pile.length) rangs.push(pile);
  return (
    <div className={s.galerie}>
      {rangs.map((r) =>
        r.length === 1 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={r[0].src} src={r[0].src} style={{ aspectRatio: r[0].ratio }} alt="" loading="lazy" className={s.pleine} />
        ) : (
          <JustifiedRow key={r[0].src} visuals={r} />
        )
      )}
    </div>
  );
}

function Logo({ dessin, className }: { dessin: "A" | "B" | "C" | "D"; className?: string }) {
  return (
    <span
      className={`${s.logo} ${s[`logo${dessin}`]} ${className ?? ""}`}
      role="img"
      aria-label="7elwa W'moura"
    />
  );
}

/* ---------- personnages (dossier du projet) ---------- */
const PERSONNAGES: { id: string; nom: string; qui: string }[] = [
  { id: "samir", nom: "Samir", qui: "Le père. PDG dépassé, héros de la saison." },
  { id: "naima", nom: "Naïma", qui: "La matriarche, cheffe pâtissière." },
  { id: "lhadj", nom: "Lhadj", qui: "Le grand-père philosophe." },
  { id: "rania", nom: "Rania", qui: "La narratrice. C'est elle qui filme." },
  { id: "hamid", nom: "Hamid", qui: "L'inspecteur d'hygiène, venu d'Oran." },
  { id: "alima", nom: "Alima", qui: "L'enceinte connectée. Elle bugue, et passe du bleu au rouge." },
];

/* ---------- générique de fin (ticket de référence) ---------- */
const DISTRIBUTION: { role: string; prenom?: string; nom: string; portrait?: string }[] = [
  { role: "Lhadj", prenom: "Chawki", nom: "Amari", portrait: "lhadj" },
  { role: "Samir", prenom: "Khaled", nom: "Nasri", portrait: "samir" },
  { role: "Rania", prenom: "Narimen", nom: "Bekkouche", portrait: "rania" },
  { role: "Naïma", prenom: "Houda", nom: "Hachemi", portrait: "naima" },
  { role: "Hamid", prenom: "Athmane", nom: "Ellakabe", portrait: "hamid" },
  { role: "Ami Benalli", prenom: "Omar", nom: "Lamiri" },
  { role: "Dans son rôle", nom: "Alima", portrait: "alima" },
];

const EQUIPE: [string, [string, string][]][] = [
  ["Production", [
    ["Production et réalisation", "Akram Chikhi"],
    ["Production et direction de la production", "Grimes Kamil Ilies"],
  ]],
  ["Mise en scène", [
    ["1er assistant réalisateur", "Mustapha Amine Bouzid Dahou"],
    ["2e assistante réalisatrice", "Mey Rebbahi"],
    ["Scripte", "Mohamed Khababa"],
  ]],
  ["Image", [
    ["Chef opérateur", "Aloui Ramy"],
    ["1er assistant caméra", "Stoff Mouhamed Lamine"],
    ["2e assistant caméra", "Merniche Amine"],
    ["DIT", "Maissa Haouas"],
    ["Chef électricien", "Moustefai Mounir"],
    ["Assistant machiniste", "Basta Fateh"],
    ["Assistant machiniste", "Djabi Taj"],
  ]],
  ["Son", [["Ingénieur du son", "Cherif Nadji Yahia"]]],
  ["Décoration", [
    ["Cheffe décoratrice", "Mekacher Nouha"],
    ["Accessoiriste, constructeur", "Bensaci Amine"],
    ["Assistant décorateur", "Douzen Mohamed Rayan"],
    ["Stagiaire décoration", "Anis Allouache"],
  ]],
  ["Costumes, maquillage", [
    ["Chef costumier", "Bekhouche Hasni"],
    ["Assistante costumière", "Manal Lekhal"],
    ["Maquilleuse", "Mecheri Houria"],
  ]],
  ["Régie", [
    ["Chef régisseur", "Hadj Cherif Ben Sayah"],
    ["Régisseur plateau", "Ammi-Said Rostom"],
    ["Régisseur", "Benadbelslam Aïssa"],
  ]],
  ["Casting", [["Chargée de casting", "Mey Haddad Mélina"]]],
  ["Post-production", [
    ["Montage et mixage", "Akram Chikhi"],
    ["VFX et motion graphics", "Grimes Kamil Ilies"],
  ]],
];

function Portrait({ id, className }: { id: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${DIR}/portraits/portrait-${id}.png`}
      alt=""
      loading="lazy"
      className={`${s.portrait} ${className ?? ""}`}
    />
  );
}

function Ticket() {
  return (
    <Rouleau className={s.ticket}>
      <div data-ligne>
        <Logo dessin="C" className={s.ticketLogo} />
      </div>
      <p data-ligne className={s.mention}>Pâtisserie familiale — Alger</p>
      <hr data-ligne className={s.tiret} />
      <h3 data-ligne className={s.bandeau}>Distribution</h3>
      {DISTRIBUTION.map((d) => (
        <Fragment key={d.nom}>
          <div data-ligne className={`${s.article}${d.nom === "Alima" ? ` ${s.alima}` : ""}`}>
            {d.portrait ? <Portrait id={d.portrait} /> : <span />}
            <p>
              <span>{d.role}</span>
              {d.prenom && <em>{d.prenom}</em>}
              <strong>{d.nom}</strong>
            </p>
          </div>
          <hr data-ligne className={s.tiret} />
        </Fragment>
      ))}
      {EQUIPE.map(([rubrique, lignes]) => (
        <Fragment key={rubrique}>
          <h3 data-ligne className={s.bandeau}>{rubrique}</h3>
          {lignes.map(([fonction, nom]) => (
            <p data-ligne key={fonction + nom} className={s.credit}>
              <span>{fonction}</span>
              <strong className={nom.length > 22 ? s.long : undefined}>{nom}</strong>
            </p>
          ))}
        </Fragment>
      ))}
      <hr data-ligne className={s.tiret} />
      <p data-ligne className={s.mention}>Une production</p>
      <div data-ligne>
        <POSTLogo className={s.post} title="POST_" />
      </div>
      <hr data-ligne className={s.tiret} />
      <p data-ligne className={s.total}>Total</p>
      <div data-ligne>
        <Logo dessin="C" className={s.ticketLogo} />
      </div>
      <hr data-ligne className={s.tiret} />
      <p data-ligne className={s.total}>Merci</p>
      <p data-ligne className={s.shukran} lang="ar" dir="rtl">شكرا</p>
    </Rouleau>
  );
}

export default function Wmoura({ project }: { project: Project }) {
  const { meta, sections } = project;
  const bloc = (id: string) => sections.find((x) => x.bloc === id);
  const generique = images("generique");
  const episodes = images("episodes");
  const tournage = images("tournage");
  const making = images("making_of");
  const suivant = meta.suivant ? getProject(meta.suivant.slug) : null;
  const suivantHero = suivant?.visuals.find((v) => v.slot === "hero");

  const fiche: [string, string][] = [
    ["Format", "15 épisodes, environ 4 min"],
    ["Tournage", "5 au 20 avril 2026"],
    ["Diffusion", "Ennahar TV et web"],
    ["Rôle de POST_", "Production, post-production, générique et habillage"],
    ["Production et direction de la production", "Grimes Kamil Ilies"],
    ["Production et réalisation", "Akram Chikhi"],
  ];

  const Texte = ({ id, num }: { id: string; num: string }) => {
    const x = bloc(id);
    if (!x) return null;
    return (
      <StickyAside className={caseCss.txt}>
        <div className={s.rubrique}>
          <span>({num})</span>
          {x.heading}
        </div>
        <div className={caseCss.body}>
          {x.body.map((p, i) => (
            <p key={i}>{typo(p)}</p>
          ))}
        </div>
      </StickyAside>
    );
  };

  return (
    <>
      <Nav />
      <main
        className={`${titre.variable} ${ticket.variable} ${arabe.variable} ${s.page}`}
        data-project="7elwa-wmoura"
      >
        {/* en-tête : le logo matrice sur un champ de points */}
        <header className={s.tete}>
          <span className={s.onde} aria-hidden />
          <h1 className={s.titre}>
            <Logo dessin="C" />
          </h1>
          <p>Pâtisserie familiale — Alger</p>
        </header>

        <div className={`${caseCss.row} ${s.ouverture}`}>
          <div className={caseCss.vis}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={generique[1].src} style={{ aspectRatio: generique[1].ratio }} alt="La caisse du générique" className={s.pleine} />
          </div>
          <StickyAside className={caseCss.txt}>
            <Link href="/travaux" className={caseCss.back}>
              ← Tous les travaux
            </Link>
            <div className={caseCss.kicker}>
              Étude de cas
              <br />
              {meta.type}
            </div>
            <p className={caseCss.lede}>{typo(meta.sousTitre)}</p>
            <div className={caseCss.dossier}>
              <div className={caseCss.dossierLabel}>(Le dossier)</div>
              <dl>
                {fiche.map(([k, v]) => (
                  <Fragment key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </Fragment>
                ))}
              </dl>
            </div>
          </StickyAside>
        </div>

        {/* la série */}
        <div className={caseCss.row}>
          <div className={caseCss.vis}>
            <Galerie vs={episodes.slice(0, 3)} large={[0]} />
          </div>
          <Texte id="lecture" num="01" />
        </div>
        <ul className={s.personnages}>
          {PERSONNAGES.map((p) => (
            <li key={p.id} className={p.id === "alima" ? s.alima : undefined}>
              <Portrait id={p.id} />
              <strong>{p.nom}</strong>
              <span>{typo(p.qui)}</span>
            </li>
          ))}
        </ul>

        {/* le tournage */}
        <div className={caseCss.row}>
          <div className={caseCss.vis}>
            <Galerie vs={[...tournage, ...making]} large={[9, 14]} />
          </div>
          <Texte id="direction" num="02" />
        </div>

        {/* le générique */}
        <div className={s.soir}>
          <div className={caseCss.row}>
            <div className={caseCss.vis}>
              <Galerie vs={generique.filter((_, i) => i !== 1)} large={[1, 4]} />
            </div>
            <Texte id="fabrication" num="03" />
          </div>
        </div>
        <section className={s.imprime} aria-label="Générique de fin">
          <span className={s.fente} aria-hidden />
          <Ticket />
        </section>

        {/* la diffusion */}
        <div className={`${caseCss.row} ${s.diffusion}`}>
          <div className={caseCss.vis}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={episodes[3].src} style={{ aspectRatio: episodes[3].ratio }} alt="" loading="lazy" className={s.pleine} />
          </div>
          <Texte id="application" num="04" />
        </div>

        <footer className={s.pied}>
          <Logo dessin="B" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${DIR}/baklava.svg`} alt="" />
          <Logo dessin="D" />
        </footer>

        {meta.suivant && (
          <NextCase titre={meta.suivant.titre} slug={meta.suivant.slug} preview={suivantHero} />
        )}
      </main>
    </>
  );
}
