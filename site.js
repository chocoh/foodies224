(function () {
  var config = window.FOODIES || {};
  var numero = String(config.numero || "").replace(/\D/g, "");

  function lien(texte) {
    return "https://wa.me/" + numero + "?text=" + encodeURIComponent(texte);
  }

  document.querySelectorAll("[data-whatsapp]").forEach(function (a) {
    if (!numero) return;
    a.href = lien(a.dataset.whatsapp);
    a.hidden = a.parentElement.hidden = false;
  });

  document.querySelectorAll("[data-mail]").forEach(function (a) {
    if (!config.mail) return;
    a.href = "mailto:" + config.mail;
    a.textContent = config.mail;
    a.hidden = a.parentElement.hidden = false;
  });

  // Le menu mobile se referme quand on choisit une rubrique.
  document.querySelectorAll(".tiroir a").forEach(function (a) {
    a.addEventListener("click", function () { a.closest("details").open = false; });
  });

  // L'en-tête devient opaque et le bouton du bas apparaît une fois l'ouverture passée.
  var haut = document.querySelector(".haut");
  var ouverture = document.querySelector(".accueil");
  var barre = document.querySelector(".barre");
  var demande = document.querySelector(".demande");
  function suivre() {
    var y = window.innerHeight;
    if (ouverture) haut.classList.toggle("clair", window.scrollY < 40);
    var passe = !ouverture || ouverture.getBoundingClientRect().bottom < y * 0.6;
    var r = demande && demande.getBoundingClientRect();
    var surFormulaire = r && r.top < y && r.bottom > 0;
    if (barre) barre.classList.toggle("visible", passe && !surFormulaire);
  }
  window.addEventListener("scroll", suivre, { passive: true });
  window.addEventListener("resize", suivre);
  suivre();

  var form = document.querySelector("form[data-debut]");
  if (!form) return;
  var champs = Array.from(form.querySelectorAll("[name]"));
  var erreur = form.querySelector(".erreur");

  function valeur(champ) {
    var v = champ.value.trim();
    return v && champ.dataset.unite ? v + " " + champ.dataset.unite : v;
  }

  function majEtiquette() {
    champs.forEach(function (champ) {
      var sortie = document.querySelector('[data-sortie="' + champ.name + '"]');
      if (!sortie) return;
      sortie.textContent = valeur(champ) || "À remplir";
      sortie.classList.toggle("vide", !valeur(champ));
    });
  }

  form.addEventListener("input", majEtiquette);
  majEtiquette();

  // Composer sa semaine : mêmes tarifs que le dossier.
  var LIVRAISON_JUSQUA_20 = 150000, LIVRAISON_PLUS_DE_20 = 100000, JUS = 18000;
  var personnes = document.getElementById("personnes");
  if (personnes) {
    var cases = Array.from(document.querySelectorAll("[data-jour]"));
    var caseJus = document.getElementById("jus");
    var c = {};
    document.querySelectorAll("[data-c]").forEach(function (e) { c[e.dataset.c] = e; });
    var gnf = function (n) { return n.toLocaleString("fr-FR").replace(/\s/g, "\u00a0") + "\u00a0GNF"; };
    var borner = function (n) { return Math.min(500, Math.max(10, Math.round(n) || 10)); };

    var plat = function (x) { return x.closest("li").querySelector("select").selectedOptions[0]; };
    var afficher = function (x) {
      var li = x.closest("li"), o = plat(x);
      li.querySelector("[data-nom]").textContent = o.value;
      li.querySelector("small").textContent = o.dataset.avec || "";
      li.querySelector(".prix").textContent = gnf(Number(o.dataset.prix));
    };

    var calculer = function (nombre) {
      var choix = cases.filter(function (x) { return x.checked; });
      var jours = choix.length;
      var repas = nombre * choix.reduce(function (t, x) { return t + Number(plat(x).dataset.prix); }, 0);
      var jus = caseJus.checked ? JUS * nombre * jours : 0;
      var livraison = jours * (nombre > 20 ? LIVRAISON_PLUS_DE_20 : LIVRAISON_JUSQUA_20);
      var total = repas + jus + livraison;
      c.libelle.textContent = nombre * jours + " repas";
      c.repas.textContent = gnf(repas);
      c["ligne-jus"].hidden = !jus;
      c.jus.textContent = gnf(jus);
      c.livraison.textContent = gnf(livraison);
      c.total.textContent = jours ? gnf(total) : "Cochez un jour";
      c.unite.textContent = jours ? "pour " + jours + (jours > 1 ? " jours" : " jour") + ", soit " + gnf(Math.round(total / (nombre * jours))) + " par repas livré" : "Le prix s’affiche dès le premier jour choisi.";
      form.elements.plats.value = choix.map(function (x) { return x.dataset.jour + "\u00a0: " + plat(x).value; }).join(", ") + (jus ? ", avec un jus" : "");
      form.elements.estimation.value = jours ? gnf(total) : "";
      majEtiquette();
    };
    var regler = function (nombre) {
      personnes.value = form.elements.repas.value = nombre;
      calculer(nombre);
    };

    document.querySelectorAll("[data-pas]").forEach(function (b) {
      b.addEventListener("click", function () { regler(borner(Number(personnes.value) + Number(b.dataset.pas))); });
    });
    personnes.addEventListener("input", function () {
      if (personnes.checkValidity() && personnes.value) regler(Number(personnes.value));
    });
    personnes.addEventListener("change", function () { regler(borner(Number(personnes.value))); });
    form.elements.repas.addEventListener("input", function () {
      if (form.elements.repas.checkValidity()) regler(Number(form.elements.repas.value));
    });
    cases.forEach(function (x) {
      afficher(x);
      x.closest("li").querySelector("select").addEventListener("change", function () {
        x.checked = true;
        afficher(x);
        calculer(borner(Number(personnes.value)));
      });
    });
    cases.concat(caseJus).forEach(function (x) {
      x.addEventListener("change", function () { calculer(borner(Number(personnes.value))); });
    });
    regler(borner(Number(personnes.value)));
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!numero) {
      erreur.textContent = "Le numéro WhatsApp n’est pas encore renseigné dans config.js.";
      return;
    }
    erreur.textContent = "";
    var lignes = champs.filter(valeur).map(function (champ) {
      return champ.dataset.nom + " : " + valeur(champ);
    });
    window.location.href = lien(form.dataset.debut + "\n\n" + lignes.join("\n"));
  });
})();
