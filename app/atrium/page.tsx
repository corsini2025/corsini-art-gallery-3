"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

const galleries = [
  { id: "artists", name: "Artists", fr: "Artistes", description: "Les artistes et leurs univers créatifs.", types: "Portraits, biographies, portfolios" },
  { id: "visual-arts", name: "Visual Arts", fr: "Arts visuels", description: "Peinture, photographie, sculpture, dessin et art numérique.", types: "Tableaux, séries, œuvres numériques" },
  { id: "architecture", name: "Architecture", fr: "Architecture", description: "Des espaces rêvés aux projets construits.", types: "Plans, maquettes, projets, photographies" },
  { id: "wearable-art", name: "Wearable Art", fr: "Art à porter", description: "Le corps comme espace de création.", types: "Costumes, objets, collections" },
  { id: "music", name: "Music & Sound", fr: "Musique et son", description: "Compositions, expériences sonores et voix.", types: "Enregistrements audio, pochettes, concerts" },
  { id: "dance", name: "Dance & Performance", fr: "Danse et performance", description: "Le geste, le mouvement et la présence.", types: "Performances, chorégraphies, vidéos" },
  { id: "cinema", name: "Cinema & Video Art", fr: "Cinéma et vidéo", description: "Films, créations audiovisuelles et images en mouvement.", types: "Films, extraits, photographies de tournage" },
  { id: "library", name: "Library", fr: "Bibliothèque", description: "Les livres, textes, essais et publications d’artistes.", types: "Couvertures, manuscrits, documents" },
  { id: "archives", name: "Archives & Publications", fr: "Archives et publications", description: "La mémoire des œuvres et des expositions.", types: "Reportages, catalogues, affiches, presse" },
];

type Draft = { id: string; gallery: string; title: string; artist: string; collection: string; file: File };
const openDB = () => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open("cam-gallery-drafts-v1", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("works", { keyPath: "id" });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function readDrafts(): Promise<Draft[]> {
  const db = await openDB();
  try { return await new Promise<Draft[]>((resolve, reject) => {
    const request = db.transaction("works", "readonly").objectStore("works").getAll();
    request.onsuccess = () => resolve(request.result as Draft[]);
    request.onerror = () => reject(request.error);
  }); } finally { db.close(); }
}
async function changeDraft(work: Draft | string) {
  const db = await openDB();
  try { await new Promise<void>((resolve, reject) => {
    const tx = db.transaction("works", "readwrite");
    const store = tx.objectStore("works");
    if (typeof work === "string") store.delete(work); else store.put(work);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }); } finally { db.close(); }
}
function LocalWork({ work, onRemove }: { work: Draft; onRemove: (id: string) => void }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const next = URL.createObjectURL(work.file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [work.file]);
  return <article className="cam-work">
    {url && (work.file.type.startsWith("image/") ? <a href={url} target="_blank" rel="noreferrer" aria-label={"Agrandir " + work.title}><img src={url} alt={work.title}/></a> : work.file.type.startsWith("video/") ? <video src={url} controls preload="metadata" playsInline/> : work.file.type.startsWith("audio/") ? <audio src={url} controls preload="metadata"/> : <a className="cam-button" href={url} download={work.file.name}>Ouvrir le document</a>)}
    <div className="cam-work-info"><h3>{work.title}</h3><p>{work.artist}{work.collection ? " · " + work.collection : ""}</p><small>Brouillon privé sur cet appareil</small><button className="cam-remove" onClick={() => onRemove(work.id)}>Retirer du brouillon</button></div>
  </article>;
}
export default function Atrium() {
  const [selected, setSelected] = useState("");
  const [guest, setGuest] = useState(false);
  const [formOpenCount, setFormOpenCount] = useState(0);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [collection, setCollection] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const mainRef = useRef<HTMLElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (guest) formRef.current?.scrollIntoView({ block: "start", behavior: "auto" });
  }, [guest, formOpenCount]);
  function openArtistForm(critical = false) {
    if (critical) { setCollection("Critical Look"); setArtist("Alessandro Corsini"); }
    setGuest(true); setFormOpenCount(n => n + 1); setMessage("");
  }
  useEffect(() => {
    const update = () => {
      setSelected(window.location.hash.slice(1));
      setMessage(""); setGuest(false);
      setTitle(""); setCollection(""); setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      mainRef.current?.scrollTo({ top: 0 });
    };
    update();
    window.addEventListener("hashchange", update);
    readDrafts().then(setDrafts).catch(() => setMessage("Le stockage local est indisponible sur cet appareil."));
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const gallery = galleries.find(g => g.id === selected);
  const works = drafts.filter(w => w.gallery === selected);
  async function addDraft(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!gallery || !title.trim() || !artist.trim() || !file) { setMessage("Renseigne le titre, le nom de l’artiste et choisis un fichier."); return; }
    if (file.type === "image/svg+xml" || (!/^(image|audio|video)\//.test(file.type) && file.type !== "application/pdf")) { setMessage("Choisis une image (JPEG, PNG ou autre format photo), un fichier audio ou vidéo, ou un PDF."); return; }
    if (file.size > 100 * 1024 * 1024) { setMessage("Le fichier dépasse la limite de 100 Mo de cet essai."); return; }
    setBusy(true);
    try {
      const draft: Draft = { id: crypto.randomUUID(), gallery: gallery.id, title: title.trim(), artist: artist.trim(), collection: collection.trim(), file };
      await changeDraft(draft);
      setDrafts(old => [draft, ...old]); setTitle(""); setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      setMessage("Brouillon enregistré sur cet appareil. Rien n’a été publié.");
    } catch { setMessage("Impossible d’enregistrer le brouillon. Vérifie l’espace disponible et conserve ton fichier original."); }
    finally { setBusy(false); }
  }
  async function removeDraft(id: string) {
    if (!window.confirm("Retirer ce brouillon de cet appareil ?")) return;
    try { await changeDraft(id); setDrafts(old => old.filter(w => w.id !== id)); setMessage("Brouillon retiré."); }
    catch { setMessage("Le brouillon n’a pas pu être retiré."); }
  }
  return <main ref={mainRef} className="cam-atrium">
    <style>{      ".cam-atrium{height:100dvh;overflow-y:auto;background:#091727;color:#e4d8c0;text-align:center;font-family:Arial,sans-serif;line-height:1.55}.cam-atrium *{box-sizing:border-box}.cam-atrium a{color:inherit}.cam-atrium button,.cam-atrium input{font:inherit}.cam-atrium button{cursor:pointer}.cam-atrium :focus-visible{outline:2px solid #e8c68a;outline-offset:4px}.cam-entrance{position:relative;width:100%;max-width:760px;margin:auto}.cam-entrance img{width:100%;height:auto;display:block}.cam-hotspot{position:absolute;border-radius:20px;border:1px solid rgba(255,215,140,.25);cursor:pointer}.cam-hotspot:hover,.cam-hotspot:focus-visible{background:rgba(255,215,140,.12);box-shadow:0 0 25px rgba(255,215,140,.4)}.cam-shell{max-width:1000px;margin:auto;padding:28px 22px 65px}.cam-header{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;border-bottom:1px solid #405064;padding-bottom:18px;text-align:left}.cam-header a{text-decoration:none}.cam-brand{font-family:Georgia,serif;font-size:20px;color:#edce95}.cam-button{display:inline-block;border:1px solid #8e826e;border-radius:5px;color:#eee4d3;background:#15273b;padding:12px 18px;font-size:16px;text-decoration:none;min-height:44px}.cam-button:hover{background:#243c53}.cam-primary{background:#d6bb86;border-color:#d6bb86;color:#142135;font-weight:600}.cam-primary:hover{background:#e8cfa3}.cam-room{text-align:left;padding-top:32px}.cam-room h1{font-family:Georgia,serif;font-weight:400;color:#f0d9ae;font-size:clamp(34px,6vw,64px);line-height:1.13;margin:10px 0 8px}.cam-subtitle{font-size:19px;color:#b9c3cf;margin:0 0 24px}.cam-room h2,.cam-directory h2{font-family:Georgia,serif;font-weight:400;font-size:29px;color:#ebd4a9;margin:0 0 12px}.cam-room h3{font-family:Georgia,serif;font-weight:400;font-size:22px;margin:0 0 8px}.cam-room p{font-size:17px;margin:0 0 16px}.cam-room small{font-size:14px;color:#bdc8d3}.cam-exhibition{margin:28px 0;padding:24px;border:1px solid #8b7854;border-radius:7px;background:#17283b}.cam-exhibition .cam-kicker{font-size:14px;color:#d9bd80;letter-spacing:.08em;text-transform:uppercase;margin-bottom:9px}.cam-exhibition h2{font-size:clamp(34px,5vw,47px);letter-spacing:.03em}.cam-empty{padding:26px 20px;border:1px dashed #516278;border-radius:8px;color:#c9d0d6;background:#102033;margin:22px 0}.cam-empty strong{display:block;color:#e6d7bd;font-size:20px;margin-bottom:8px}.cam-empty p{margin-bottom:0}.cam-form{scroll-margin-top:12px;display:grid;gap:15px;max-width:660px;margin:24px 0;padding:23px;background:#132437;border:1px solid #506079;border-radius:8px}.cam-form label{display:grid;gap:6px;color:#ded7c9;font-size:16px}.cam-form input{width:100%;min-width:0;padding:12px;border:1px solid #728398;border-radius:5px;background:#091a2c;color:#f4ead6}.cam-form input::file-selector-button{background:#d6bb86;color:#142135;border:0;border-radius:4px;padding:8px;margin-right:8px}.cam-note{font-size:15px!important;color:#c7cfd8}.cam-message{padding:12px 15px;color:#f2dcae;background:#24374a;border:1px solid #63758a;border-radius:6px;font-size:16px}.cam-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:18px;margin:20px 0}.cam-work{border:1px solid #526276;background:#122235;border-radius:8px;overflow:hidden}.cam-work a{display:block}.cam-work img,.cam-work video{display:block;width:100%;max-height:440px;object-fit:contain;background:#08121f}.cam-work audio{width:100%;margin:12px 0}.cam-work-info{padding:16px}.cam-work-info p{margin-bottom:6px;font-size:16px}.cam-remove{display:block;background:transparent;border:0;color:#e4bfb4;padding:12px 0 0;text-align:left;text-decoration:underline;font-size:14px!important}.cam-directory{max-width:760px;margin:auto;padding:24px 18px 48px;text-align:left}.cam-directory nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.cam-directory a{display:flex;align-items:center;justify-content:center;text-align:center;font-size:16px;min-height:65px;padding:12px 8px;text-decoration:none;background:#132538;border:1px solid #8b7854;border-radius:6px;color:#f0d9b1}.cam-directory a:hover{background:#263b51}.cam-room-nav{display:flex;flex-wrap:wrap;gap:9px;margin-top:35px;padding-top:20px;border-top:1px solid #405064}.cam-room-nav a{font-size:15px;padding:10px 13px;text-decoration:none;border:1px solid #506079;border-radius:6px}.cam-room-nav a[aria-current=page]{border-color:#d5b77c;color:#ffdfa7;background:#24374a}@media(max-width:520px){.cam-shell{padding:20px 16px 48px}.cam-header{align-items:flex-start}.cam-room{padding-top:25px}.cam-directory nav{grid-template-columns:repeat(2,minmax(0,1fr))}.cam-exhibition,.cam-form{padding:18px}.cam-subtitle{font-size:17px}}"    }</style>
    {!gallery ? <><div className="cam-entrance">
      <img src="/ATRIUM.PNG" alt="Corsini Art Museum Atrium"/>
      {galleries.map((g, i) => <a key={g.id} href={"#" + g.id} aria-label={g.name} title={g.name} className="cam-hotspot" style={{left: (6 + (i % 3) * 31) + "%", top: (58 + Math.floor(i / 3) * 10.7) + "%", width: "29%", height: "10%"}}/>)}
    </div><section className="cam-directory"><h2>Les neuf galeries</h2><nav aria-label="Les neuf galeries">{galleries.map(g => <a key={g.id} href={"#" + g.id}>{g.name}</a>)}</nav></section></> :
    <div className="cam-shell"><header className="cam-header"><a className="cam-brand" href="#atrium">Corsini Art Museum</a><a href="#atrium" className="cam-button">Retour à l’atrium</a></header>
      <section className="cam-room" aria-labelledby="gallery-title">
        <p className="cam-note">Corsini Art Museum · {gallery.fr}</p>
        <h1 id="gallery-title">{gallery.name}</h1><p className="cam-subtitle">{gallery.description}</p>
        {gallery.id === "visual-arts" && <article className="cam-exhibition"><p className="cam-kicker">Exposition en préparation</p><h2>CRITICAL LOOK</h2><p>Alessandro Corsini</p><p className="cam-note">Tableaux, film de l’exposition et reportage Radio-Canada : les documents seront ajoutés par l’artiste.</p><button className="cam-button" onClick={() => openArtistForm(true)}>Ajouter une œuvre à Critical Look</button></article>}
        <h2>{gallery.id === "artists" ? "Les artistes" : "Collections et œuvres"}</h2>
        {!guest || !works.length ? <div className="cam-empty"><strong>La salle est prête.</strong><p>{gallery.types} seront présentés ici. Aucune œuvre n’a encore été publiée.</p></div> : null}
        <button className="cam-button" aria-expanded={guest} onClick={() => guest ? setGuest(false) : openArtistForm()}>{guest ? "Fermer le formulaire" : "Ajouter une œuvre (essai artiste)"}</button>
        {guest && <><form ref={formRef} className="cam-form" onSubmit={addDraft}><h2>Ajouter une œuvre</h2><p className="cam-note">Mode d’essai : les fichiers restent dans ce navigateur et ne sont ni publiés ni partagés avec les invités.</p><label>Choisir une image, un poster ou un autre fichier (100 Mo maximum)<input ref={fileRef} type="file" accept="image/*,audio/*,video/*,application/pdf" required onChange={e => setFile(e.target.files?.[0] || null)}/></label><label>Nom de l’artiste<input required value={artist} onChange={e => setArtist(e.target.value)} maxLength={120}/></label><label>Titre<input required value={title} onChange={e => setTitle(e.target.value)} maxLength={180}/></label><label>Collection ou exposition (facultatif)<input value={collection} onChange={e => setCollection(e.target.value)} maxLength={120}/></label><button className="cam-button cam-primary" type="submit" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer le brouillon"}</button>{message && <p className="cam-message" role="status">{message}</p>}<button type="button" className="cam-button" onClick={() => {setGuest(false); mainRef.current?.scrollTo({top:0});}}>Fermer le formulaire</button></form>{works.length > 0 && <><h2>Mes brouillons dans cette salle</h2><div className="cam-grid">{works.map(work => <LocalWork key={work.id} work={work} onRemove={removeDraft}/>)}</div></>}</>}
        {!guest && message && <p className="cam-message" role="status">{message}</p>}
        <nav className="cam-room-nav" aria-label="Autres galeries">{galleries.map(g => <a key={g.id} href={"#" + g.id} aria-current={g.id === selected ? "page" : undefined}>{g.name}</a>)}</nav>
      </section></div>}
  </main>;
}
