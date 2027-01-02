"use strict";
(() => {
  const APP = [
    { chiave: "windows", progetto: "StefanoBarbaria/Sussurro-App-Windows-Update", estensione: ".exe" },
    { chiave: "android", progetto: "Morf69/sussurro-app-android", estensione: ".apk" },
    { chiave: "linux", progetto: "Morf69/sussurro-app-linux", estensione: ".tar.gz" },
  ];
  const ATTESA_MS = 8000;

  const sistemaCorrente = () => {
    const ua = navigator.userAgent || "";
    if (/Android/i.test(ua)) return "android";
    if (/(iPhone|iPad|iPod)/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
    if (/Windows/i.test(ua)) return "windows";
    if (/Linux/i.test(ua)) return "linux";
    return null;
  };

  const evidenziaSistema = () => {
    const qui = sistemaCorrente();
    if (!qui || qui === "ios") return;
    const scheda = document.querySelector('.scheda[data-sistema="' + qui + '"]');
    if (!scheda) return;
    scheda.classList.add("consigliata");
    const badge = scheda.querySelector(".distintivo-dispositivo");
    if (badge) badge.hidden = false;
  };

  const CHIARI_INVITO = ["v", "n", "i", "c", "a"];
  const CARATTERI_VALIDI = /^[A-Za-z0-9._:~%-]+$/;
  const MAX_INVITO = 8000;
  let invitoCorrenteUrl = "";
  let timerCopia = null;

  const leggiInvito = () => {
    const rawHash = window.location.hash || "";
    const frammento = rawHash.startsWith("#") ? rawHash.slice(1) : rawHash;
    if (!frammento) return { stato: "assente" };
    if (frammento.length > MAX_INVITO) return { stato: "invalido" };

    const parti = frammento.split("&");
    if (parti.length !== CHIARI_INVITO.length) return { stato: "invalido" };

    const campi = Object.create(null);
    for (const parte of parti) {
      const eq = parte.indexOf("=");
      if (eq <= 0) return { stato: "invalido" };
      const chiave = parte.slice(0, eq);
      const valore = parte.slice(eq + 1);
      if (!CHIARI_INVITO.includes(chiave) || chiave in campi) return { stato: "invalido" };
      if (!CARATTERI_VALIDI.test(valore)) return { stato: "invalido" };
      campi[chiave] = valore;
    }

    if (campi.v !== "2") return { stato: "invalido" };

    let nome = "";
    try {
      nome = decodeURIComponent(campi.n);
    } catch {
      return { stato: "invalido" };
    }
    if (!nome.trim() || /[\u0000-\u001F\u007F]/.test(nome)) return { stato: "invalido" };

    const controllato = CHIARI_INVITO.map((k) => k + "=" + campi[k]).join("&");
    return {
      stato: "valido",
      nome,
      url: "sussurro://invito#" + controllato,
    };
  };

  const copiaTesto = async (testo) => {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(testo);
        return true;
      } catch {
        // Fallback sotto se il browser nega la clipboard asincrona.
      }
    }
    const area = document.createElement("textarea");
    area.value = testo;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    area.style.pointerEvents = "none";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  };

  const mostraInvito = () => {
    const riquadro = document.querySelector("[data-invito]");
    const validoBox = document.querySelector("[data-invito-valido]");
    const erroreBox = document.querySelector("[data-invito-errore]");
    const nomeEl = document.querySelector("[data-nome-server]");
    const androidBox = document.querySelector("[data-invito-android]");
    const desktopBox = document.querySelector("[data-invito-desktop]");
    const iosBox = document.querySelector("[data-invito-ios]");
    const apriLink = document.querySelector("[data-apri-invito]");
    const fondo = document.querySelector("[data-frase-fondo]");
    if (!riquadro || !validoBox || !erroreBox || !nomeEl || !androidBox || !desktopBox || !iosBox || !apriLink || !fondo) {
      return;
    }

    const esito = leggiInvito();
    invitoCorrenteUrl = "";
    apriLink.removeAttribute("href");
    nomeEl.textContent = "";
    document.querySelectorAll("[data-stato-copia]").forEach((el) => {
      el.textContent = "";
    });

    if (esito.stato === "assente") {
      riquadro.hidden = true;
      validoBox.hidden = true;
      erroreBox.hidden = true;
      fondo.hidden = false;
      return;
    }

    if (esito.stato === "invalido") {
      riquadro.hidden = false;
      validoBox.hidden = true;
      erroreBox.hidden = false;
      androidBox.hidden = true;
      desktopBox.hidden = true;
      iosBox.hidden = true;
      fondo.hidden = false;
      return;
    }

    invitoCorrenteUrl = esito.url;
    nomeEl.textContent = esito.nome;
    riquadro.hidden = false;
    validoBox.hidden = false;
    erroreBox.hidden = true;
    fondo.hidden = true;

    const qui = sistemaCorrente();
    androidBox.hidden = qui !== "android";
    iosBox.hidden = qui !== "ios";
    desktopBox.hidden = qui === "android" || qui === "ios";
    if (qui === "android") {
      apriLink.href = esito.url;
    }
  };

  document.querySelectorAll("[data-copia-invito]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!invitoCorrenteUrl) return;
      const contenitore = btn.closest(".invito-azioni");
      const statoEl = contenitore ? contenitore.querySelector("[data-stato-copia]") : null;
      const ok = await copiaTesto(invitoCorrenteUrl);
      if (statoEl) {
        statoEl.textContent = ok
          ? "Invito copiato negli appunti."
          : "Impossibile copiare automaticamente da questo browser.";
        if (timerCopia !== null) window.clearTimeout(timerCopia);
        timerCopia = window.setTimeout(() => {
          statoEl.textContent = "";
        }, 3000);
      }
    });
  });

  const versionePulita = (tag) => {
    if (typeof tag !== "string") return "";
    const pulita = tag.trim().replace(/^v(?=\d)/i, "");
    return /^\d{1,4}(?:\.\d{1,4}){1,3}$/.test(pulita) ? pulita : "";
  };

  const scaricoSicuro = (dati, app) => {
    if (!dati || !Array.isArray(dati.assets)) return null;
    const prefisso = "https://github.com/" + app.progetto + "/releases/download/";
    const voce = dati.assets.find((a) => {
      if (!a || typeof a.name !== "string" || typeof a.browser_download_url !== "string") return false;
      const nome = a.name.toLowerCase();
      const url = a.browser_download_url;
      return nome.endsWith(app.estensione)
        && url.startsWith(prefisso)
        && url.toLowerCase().endsWith(app.estensione)
        && !/[\s<>"'`]/.test(url);
    });
    if (!voce) return null;
    return {
      url: voce.browser_download_url,
      versione: versionePulita(dati.tag_name),
    };
  };

  const aggiornaApp = async (app) => {
    const scheda = document.querySelector('.scheda[data-sistema="' + app.chiave + '"]');
    if (!scheda) return;
    const tasto = scheda.querySelector("[data-scarica]");
    const verEl = scheda.querySelector("[data-versione]");
    const ripiego = "https://github.com/" + app.progetto + "/releases/latest";
    if (!tasto || !verEl) return;

    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), ATTESA_MS) : null;

    try {
      const risposta = await fetch("https://api.github.com/repos/" + app.progetto + "/releases/latest", {
        headers: { Accept: "application/vnd.github+json" },
        referrerPolicy: "no-referrer",
        signal: controller ? controller.signal : undefined,
      });
      if (!risposta.ok) throw new Error("http");
      const dati = await risposta.json();
      const trovato = scaricoSicuro(dati, app);
      if (!trovato) throw new Error("asset");
      tasto.href = trovato.url;
      if (trovato.versione) {
        verEl.textContent = "Versione " + trovato.versione;
        verEl.hidden = false;
      } else {
        verEl.textContent = "";
        verEl.hidden = true;
      }
    } catch {
      tasto.href = ripiego;
      verEl.textContent = "";
      verEl.hidden = true;
    } finally {
      if (timer !== null) window.clearTimeout(timer);
    }
  };

  evidenziaSistema();
  mostraInvito();
  window.addEventListener("hashchange", mostraInvito);
  APP.forEach(aggiornaApp);
})();
