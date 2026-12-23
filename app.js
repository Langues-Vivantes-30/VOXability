// app.js — VOXability : logique des 3 modes (Vanilla JS)
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const NIVEAUX = { pre_a1: 'Pré-A1', a1: 'A1' };
const TITRES = { repeter: 'Mode 1 · Répéter', produire: 'Mode 2 · Produire', seance: 'Mode 3 · Mener la séance' };

// État de la session (l'historique survit à la navigation entre sections)
const S = { mode: null, item: null, idx: {}, target: null, reps: 0, turns: [], logged: false, listening: false, history: [] };

/* ---------- Navigation ---------- */
document.querySelectorAll('.mode').forEach(b => b.onclick = () => { S.mode = b.dataset.mode; $('#home').hidden = true; $('#train').hidden = false; suivant(); });
$('#btn-home').onclick = () => { stopMic(); $('#train').hidden = true; $('#home').hidden = false; };
$('#niveau').onchange = suivant;
$('#btn-suivant').onclick = suivant;

function niveau() { return $('#niveau').value; }
function learn() { return $('#apprentissage').checked; }
function fb(html) { $('#feedback').innerHTML = html; }

function suivant() {
  stopMic();
  const liste = DONNEES[S.mode][niveau()], k = S.mode + niveau();
  S.idx[k] = ((S.idx[k] ?? -1) + 1) % liste.length;
  S.item = liste[S.idx[k]];
  Object.assign(S, { target: S.mode === 'repeter' ? S.item.texte : null, reps: 0, turns: [], logged: false });
  $('#mode-titre').textContent = TITRES[S.mode];
  $('#consigne').textContent = S.item.texte || S.item.contexte || S.item.situation;
  $('#btn-ecouter').hidden = !S.target;
  $('#btn-analyse').hidden = S.mode !== 'seance';
  fb('<p class="vide">Appuyez sur « Parler » et lancez-vous.</p>');
}

/* ---------- Voix : synthèse (TTS) ---------- */
function parler(texte) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texte);
  u.lang = 'en-GB'; u.rate = 0.85;
  const v = speechSynthesis.getVoices().find(v => v.lang.startsWith('en-GB')) || speechSynthesis.getVoices().find(v => v.lang.startsWith('en'));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
$('#btn-ecouter').onclick = () => S.target && parler(S.target);

/* ---------- Voix : reconnaissance (aucun enregistrement audio) ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec, finalText = '';

$('#btn-micro').onclick = () => S.listening ? rec.stop() : startMic();

function startMic() {
  if (!SR) return fb('<p class="ko">Reconnaissance vocale indisponible. Utilisez Chrome ou Edge.</p>');
  rec = new SR();
  rec.lang = 'en-GB';
  rec.interimResults = true;
  rec.continuous = S.mode === 'seance'; // plusieurs phrases d'affilée en mode 3
  finalText = '';
  rec.onstart = () => setMic(true);
  rec.onresult = e => { // affichage en temps réel
    let interim = '';
    finalText = '';
    for (const r of e.results) (r.isFinal ? (finalText += r[0].transcript + ' ') : (interim += r[0].transcript));
    fb(`<p>J'entends :</p><div class="entendu">${esc(finalText + interim)}</div>`);
  };
  rec.onerror = e => { setMic(false); fb(`<p class="ko">Micro indisponible (${esc(e.error)}). Autorisez le micro dans le navigateur.</p>`); };
  rec.onend = () => { setMic(false); if (finalText.trim()) traiter(finalText.trim()); };
  rec.start();
}
function stopMic() { if (S.listening && rec) rec.abort(); setMic(false); }
function setMic(on) {
  S.listening = on;
  $('#btn-micro').setAttribute('aria-pressed', on);
  $('#micro-label').textContent = on ? 'Arrêter' : 'Parler';
  $('#micro-etat').textContent = on ? 'Je vous écoute…' : '';
}

/* ---------- Comparaison (tolérance ponctuation/casse, 1 erreur sur ~7 mots) ---------- */
const norm = t => t.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean);
function distance(a, b) { // Levenshtein sur les mots
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
  return d[a.length][b.length];
}
function similaire(a, b) { const x = norm(a), y = norm(b); return distance(x, y) <= Math.floor(y.length * 0.15); }

/* ---------- Traitement d'une prise de parole ---------- */
async function traiter(texte) {
  const heard = `<p>J'ai compris :</p><div class="entendu">${esc(texte)}</div>`;

  // Répétition (mode 1, ou phase de répétition du mode 2 après validation)
  if (S.target) {
    if (similaire(texte, S.target)) {
      S.reps++;
      const besoin = learn() ? 3 : 1;
      if (S.reps >= besoin) {
        fb(heard + `<p class="ok">Prononciation validée ✔ ${learn() ? '3/3' : ''}</p>`);
        log(S.target);
      } else fb(heard + `<p class="ok">Bien compris ! ${S.reps}/3</p><p>Redites-la encore.</p>`);
    } else fb(heard + `<p class="ko">Pas tout à fait compris.</p><p>Attendu : <strong>${esc(S.target)}</strong></p><p>Écoutez l'exemple et réessayez.</p>`);
    return;
  }

  // Mode 3 : on accumule les prises de parole, l'analyse se lance via le bouton
  if (S.mode === 'seance') {
    S.turns.push(texte);
    fb(`<p>Vos consignes (${S.turns.length}) :</p>` + S.turns.map(t => `<div class="entendu">${esc(t)}</div>`).join('') +
       `<p>Continuez, puis cliquez sur « Analyser ma séance ».</p>`);
    return;
  }

  // Mode 2 : vérification Gemini
  fb(heard + '<p>Analyse en cours…</p>');
  const r = await gemini(`Contexte de classe : ${S.item.contexte}\nPhrase prononcée par l'enseignant : "${texte}"\nVérifie la correction linguistique et l'adaptation au niveau des élèves (phrase courte, vocabulaire simple).`);
  if (!r) return;
  const ok = r.verdict === 'Validé';
  fb(heard + verdict(r));
  if (ok) {
    if (learn()) { S.target = texte; S.reps = 0; $('#btn-ecouter').hidden = false; fb($('#feedback').innerHTML + '<p>Maintenant, répétez cette consigne 3 fois (0/3).</p>'); }
    else log(texte);
  }
}

$('#btn-analyse').onclick = async () => { // mode 3
  if (!S.turns.length) return fb('<p class="ko">Parlez d\'abord : au moins 3 consignes.</p>');
  fb('<p>Analyse en cours…</p>');
  const r = await gemini(`Situation de classe : ${S.item.situation}\nConsignes prononcées dans l'ordre :\n${S.turns.map((t, i) => `${i + 1}. "${t}"`).join('\n')}\nVérifie : au moins 3 consignes, leur pertinence, leur enchaînement logique, leur correction et leur adaptation au niveau.`);
  if (!r) return;
  fb(`<p>Transcription :</p>` + S.turns.map(t => `<div class="entendu">${esc(t)}</div>`).join('') + verdict(r));
  if (r.verdict === 'Validé') log(S.turns.join(' / '));
};

function verdict(r) { return `<p class="${r.verdict === 'Validé' ? 'ok' : 'ko'}">${esc(r.verdict)}</p><p>${esc(r.conseil)}</p>`; }

function log(texte) { // historique pour le PDF (une seule fois par item)
  if (S.logged) return;
  S.logged = true;
  S.history.push({ mode: TITRES[S.mode], niveau: NIVEAUX[niveau()], contexte: S.item.texte || S.item.contexte || S.item.situation, texte });
}

/* ---------- Gemini ---------- */
// Nom du modèle : à changer ici si Google en retire un (erreur 404).
// Liste à jour : https://ai.google.dev/gemini-api/docs/deprecations
const MODELE = 'gemini-3.5-flash-lite';

async function gemini(consigne) {
  const cle = localStorage.getItem('vox_gemini_key');
  if (!cle) { fb('<p class="ko">Ajoutez votre clé Gemini dans « Paramètres ».</p>'); $('#dlg').showModal(); return null; }
  const prompt = `Tu aides un enseignant français du 1er degré, débutant en anglais. Niveau des élèves : ${NIVEAUX[niveau()]}.
${consigne}
La transcription vient d'une reconnaissance vocale : ignore ponctuation et majuscules.
Réponds UNIQUEMENT en JSON : {"verdict":"Validé" ou "À améliorer","conseil":"conseil bienveillant de 1 à 3 phrases en français, avec une formulation anglaise correcte si utile"}`;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELE}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cle },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error('HTTP ' + res.status + (err.error?.message ? ' : ' + err.error.message : ''));
    }
    const data = await res.json();
    return JSON.parse(data.candidates[0].content.parts[0].text.replace(/```json|```/g, '').trim());
  } catch (e) {
    fb(`<p class="ko">Analyse impossible (${esc(e.message)}). Vérifiez votre clé et votre connexion.</p>`);
    return null;
  }
}

/* ---------- Paramètres ---------- */
$('#btn-settings').onclick = () => { $('#cle').value = localStorage.getItem('vox_gemini_key') || ''; $('#dlg').showModal(); };
$('#btn-save-key').onclick = () => localStorage.setItem('vox_gemini_key', $('#cle').value.trim());

/* ---------- Export PDF (jsPDF) ---------- */
$('#btn-pdf').onclick = () => {
  if (!S.history.length) return alert('Aucune consigne validée pour le moment.');
  const doc = new window.jspdf.jsPDF();
  let y = 20;
  doc.setFontSize(18); doc.text('VOXability - Mes consignes travaillées', 15, y); y += 8;
  doc.setFontSize(10); doc.text(new Date().toLocaleDateString('fr-FR'), 15, y); y += 10;
  doc.setFontSize(12);
  S.history.forEach((h, i) => {
    const lignes = doc.splitTextToSize(`${i + 1}. [${h.mode} - ${h.niveau}] ${h.contexte}`, 180).concat(doc.splitTextToSize('   -> ' + h.texte, 180));
    if (y + lignes.length * 6 > 280) { doc.addPage(); y = 20; }
    doc.text(lignes, 15, y); y += lignes.length * 6 + 4;
  });
  doc.save('voxability-consignes.pdf');
};

speechSynthesis.getVoices(); // précharge les voix
