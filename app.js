// AfriReach — client application. Only the public publishable key is used here.
const SUPABASE_URL = "https://jdzseeodhdzbqvvubtnw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Rl-SRvW-5gH5T61xuGLg1w_lwD6qRxd";
const db = window.supabase?.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const yearNode = document.getElementById("year");
if (yearNode) yearNode.textContent = new Date().getFullYear();

const $ = id => document.getElementById(id);
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[c]));
const money = value => new Intl.NumberFormat("fr-FR", {maximumFractionDigits:0}).format(Number(value || 0)) + " XOF";
const SIGNUPS_OPEN = true;
let authMode = "signin";
let currentUser = null;
let currentProfile = null;
let selectedAccessRole = null;

function showMessage(id, message, error = false) {
  const el = $(id);
  if (!el) return;
  el.textContent = message;
  el.classList.toggle("is-error", error);
  el.classList.toggle("is-success", !error);
}

function setAuthMode(mode) {
  if (mode === "signup" && !SIGNUPS_OPEN) mode = "signin";
  authMode = mode;
  $("signupFields").hidden = mode !== "signup";
  $("authName").required = mode === "signup";
  $("authRole").required = mode === "signup";
  $("authCountry").required = mode === "signup";
  $("authLegal").required = mode === "signup";
  $("authAge").required = mode === "signup";
  $("authPassword").autocomplete = mode === "signup" ? "new-password" : "current-password";
  $("authSubmit").innerHTML = mode === "signup" ? 'Créer mon compte <span>→</span>' : 'Me connecter <span>→</span>';
  $("selectedRoleTitle").textContent = mode === "signup"
    ? "Créer mon compte " + roleLabel($("authRole").value)
    : "Connexion";
  $("authSwitch").innerHTML = mode === "signup"
    ? 'Vous avez déjà un compte ? <button type="button" data-auth-switch="signin">Se connecter</button>'
    : SIGNUPS_OPEN
      ? 'Vous n’avez pas encore de compte ? <button type="button" data-auth-switch="roles">Choisir un profil</button>'
      : 'Créez votre compte pour rejoindre AfriReach.';
  $("resendConfirmation")?.setAttribute("hidden", "");
  showMessage("authMessage", mode === "signup"
    ? "Renseignez vos informations pour créer votre compte."
    : "Connectez-vous à votre espace AfriReach.");
}
function roleLabel(role) {
  return role === "advertiser" ? "annonceur" : role === "creator" ? "créateur" : "participant";
}
document.querySelectorAll("[data-role-choice]").forEach(button => button.addEventListener("click", () => {
  selectedAccessRole = button.dataset.roleChoice;
  $("authRole").value = selectedAccessRole;
  $("espace-membre").hidden = false;
  setAuthMode(SIGNUPS_OPEN ? "signup" : "signin");
  if (!SIGNUPS_OPEN) showMessage("authMessage", "Choisissez votre profil et créez votre compte AfriReach.");
  $("espace-membre").scrollIntoView({behavior:"smooth",block:"start"});
}));
$("backToRoles")?.addEventListener("click", () => {
  $("espace-membre").hidden = true;
  document.querySelector(".role-home")?.scrollIntoView({behavior:"smooth",block:"start"});
});
$("authSwitch")?.addEventListener("click", event => {
  const button = event.target.closest("[data-auth-switch]");
  if (!button) return;
  if (button.dataset.authSwitch === "signin") setAuthMode("signin");
  else {
    $("espace-membre").hidden = true;
    document.querySelector(".role-home")?.scrollIntoView({behavior:"smooth",block:"start"});
  }
});

async function handleAuth(event) {
  event.preventDefault();
  if (!db) return showMessage("authMessage", "Connexion au service indisponible. Rechargez la page.", true);
  const form = new FormData(event.currentTarget);
  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");
  const button = $("authSubmit");
  button.disabled = true;
  button.textContent = "Veuillez patienter…";
  try {
    if (authMode === "signup") {
      const {data, error} = await db.auth.signUp({
        email, password,
        options: {emailRedirectTo: new URL("./", window.location.href).toString(), data: {
          display_name: String(form.get("display_name") || "").trim(),
          account_type: ["creator","advertiser"].includes(form.get("account_type")) ? form.get("account_type") : "participant",
          legal_acceptance: $("authLegal").checked,
          age_confirmation: $("authAge").checked,
          country: String(form.get("country") || "Togo")
        }}
      });
      if (error) throw error;
      const requestedRole = String(form.get("account_type") || "participant");
      if (data.session) {
        showMessage("authMessage", "Compte créé. Ouverture de votre espace…");
        await loadMemberArea();
        if (requestedRole === "advertiser") showMessage("dashboardMessage", "Votre demande annonceur est enregistrée. L'accès annonceur sera activé après vérification.");
      } else {
        setAuthMode("signin");
        showMessage("authMessage", requestedRole === "advertiser"
          ? "Compte créé. Confirmez votre e-mail ; votre demande annonceur sera ensuite vérifiée par l'administration."
          : "Compte créé. Vérifiez votre boîte e-mail pour confirmer votre adresse, puis connectez-vous.");
      }
    } else {
      const {error} = await db.auth.signInWithPassword({email, password});
      if (error) throw error;
      showMessage("authMessage", "Connexion réussie.");
      await loadMemberArea();
    }
  } catch (error) {
    const message = error.message || "Une erreur est survenue.";
    if (/email not confirmed/i.test(message)) $("resendConfirmation")?.removeAttribute("hidden");
    showMessage("authMessage", /email not confirmed/i.test(message)
      ? "Votre adresse e-mail n'est pas encore confirmée. Consultez votre boîte mail ou demandez un nouvel e-mail."
      : message, true);
  } finally {
    button.disabled = false;
    button.innerHTML = authMode === "signup" ? 'Créer mon compte <span>→</span>' : 'Me connecter <span>→</span>';
  }
}
$("authForm")?.addEventListener("submit", handleAuth);
$("resendConfirmation")?.addEventListener("click", async () => {
  const email = $("authEmail").value.trim().toLowerCase();
  if (!email) return showMessage("authMessage", "Saisissez d'abord votre adresse e-mail.", true);
  const button = $("resendConfirmation");
  button.disabled = true;
  try {
    const {error} = await db.auth.resend({
      type: "signup",
      email,
      options: {emailRedirectTo: new URL("./", window.location.href).toString()}
    });
    if (error) throw error;
    showMessage("authMessage", "Nouvel e-mail envoyé. Vérifiez aussi vos courriers indésirables.");
  } catch (error) {
    showMessage("authMessage", error.message || "Impossible de renvoyer l'e-mail.", true);
  } finally {
    button.disabled = false;
  }
});

async function loadMemberArea(expectedRole = selectedAccessRole) {
  if (!db) return;
  const {data:{user}} = await db.auth.getUser();
  currentUser = user;
  if (!user) {
    document.querySelector(".role-home")?.removeAttribute("hidden");
    $("espace-membre").hidden = true;
    $("authCard").hidden = false;
    $("memberDashboard").hidden = true;
    return;
  }
  document.querySelector(".role-home")?.setAttribute("hidden", "");
  $("espace-membre").hidden = false;
  const {data:profile, error} = await db.from("profiles").select("id,display_name,country,account_type,requested_account_type").eq("id", user.id).single();
  if (error) {
    showMessage("dashboardMessage", "Profil introuvable. Contactez le support AfriReach.", true);
    $("authCard").hidden = false;
    $("memberDashboard").hidden = true;
    return;
  }
  const {data:adminRecord} = await db.from("platform_admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (expectedRole && !adminRecord && profile.account_type !== expectedRole && profile.requested_account_type !== expectedRole) {
    await db.auth.signOut();
    $("espace-membre").hidden = false;
    $("authCard").hidden = false;
    $("memberDashboard").hidden = true;
    document.querySelector(".role-home")?.removeAttribute("hidden");
    showMessage("authMessage", "Ce compte ne correspond pas au profil choisi. Sélectionnez le bon profil pour vous connecter.", true);
    return;
  }
  selectedAccessRole = profile.account_type || expectedRole;
  currentProfile = profile;
  $("authCard").hidden = true;
  $("memberDashboard").hidden = false;
  $("welcomeTitle").textContent = "Bonjour, " + profile.display_name;
  $("profileRole").textContent = profile.account_type === "creator" ? "Créateur" : profile.account_type === "advertiser" ? "Annonceur" : profile.requested_account_type === "advertiser" ? "Demande annonceur en attente" : "Participant";
  await renderDashboard();
}

async function renderDashboard() {
  const root = $("dashboardContent");
  root.innerHTML = '<div class="dashboard-loading">Chargement de votre espace…</div>';
  const {data:adminRecord} = await db.from("platform_admins").select("user_id").eq("user_id", currentUser.id).maybeSingle();
  if (adminRecord) return renderAdminDashboard(root);
  if (currentProfile.account_type === "advertiser") return renderAdvertiserDashboard(root);
  return renderParticipantDashboard(root);
}

async function renderParticipantDashboard(root) {
  const isCreator = currentProfile.account_type === "creator";
  const [{data:allCampaigns,error:campaignError},{data:applications}] = await Promise.all([
    db.from("campaigns").select("id,title,description,campaign_type,country,participant_reward,participant_slots,status").eq("status","active").order("created_at",{ascending:false}).limit(50),
    db.from("campaign_applications").select("id,campaign_id,status,proof_reference,applied_at").eq("participant_id",currentUser.id).order("applied_at",{ascending:false}).limit(30)
  ]);
  const campaigns = (allCampaigns || []).filter(c => isCreator
    ? c.campaign_type === "creator_collaboration"
    : true);
  const applied = new Set((applications || []).map(a => a.campaign_id));
  const campaignHtml = campaigns.map(c =>
    '<article class="member-item"><div><h4>' + escapeHtml(c.title) +
    '</h4><p>' + escapeHtml(c.description) + '</p><small>' + escapeHtml(c.country) +
    ' · Récompense : ' + money(c.participant_reward) + '</small></div>' +
    '<button class="mini-button" data-apply="' + c.id + '"' +
    (applied.has(c.id) ? ' disabled' : '') + '>' +
    (applied.has(c.id) ? 'Demande envoyée' : (c.campaign_type === "creator_collaboration" ? 'Demander une collaboration' : 'Voir / participer')) + '</button></article>'
  ).join("");
  const applicationHtml = (applications || []).map(a => {
    const action = a.status === "accepted"
      ? '<label class="upload-proof">Envoyer ma preuve<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" data-proof="' + a.id + '"></label>'
      : '<span class="status-pill">' + escapeHtml(a.status) + '</span>';
    return '<article class="member-item compact"><div><b>Ma candidature</b></div>' + action + '</article>';
  }).join("");
  root.innerHTML =
    '<div class="member-summary"><b>' + (isCreator ? 'Collaborations disponibles' : 'Missions et collaborations disponibles') + '</b><span>' + campaigns.length + '</span></div>' +
    '<div class="member-list">' + (campaignError ? '<p class="empty-state">Impossible de charger les opportunités.</p>' : campaignHtml || '<p class="empty-state">Aucune opportunité disponible pour le moment.</p>') + '</div>' +
    (applicationHtml ? '<h4 class="subheading">Mes activités</h4><div class="member-list">' + applicationHtml + '</div>' : '') +
    '<h4 class="subheading">Mes paiements</h4><div id="myPayouts" class="member-list"><p class="empty-state">Chargement des paiements…</p></div>';

  root.querySelectorAll("[data-apply]").forEach(button => button.addEventListener("click", () => applyToCampaign(button.dataset.apply, button)));
  root.querySelectorAll("[data-proof]").forEach(input => input.addEventListener("change", () => uploadApplicationProof(input.dataset.proof, input.files?.[0])));
  await loadParticipantPayouts();
}
async function applyToCampaign(campaignId, button) {
  button.disabled = true;
  const {error} = await db.from("campaign_applications").insert({campaign_id:campaignId,participant_id:currentUser.id,status:"applied"});
  if (error && !error.message.includes("duplicate")) showMessage("dashboardMessage", error.message, true);
  else showMessage("dashboardMessage", "Votre candidature a été enregistrée.");
  await renderDashboard();
}

async function uploadApplicationProof(applicationId, file) {
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) return showMessage("dashboardMessage", "Fichier trop volumineux : maximum 5 Mo.", true);
  const allowed = ["image/jpeg","image/png","image/webp","application/pdf"];
  if (!allowed.includes(file.type)) return showMessage("dashboardMessage", "Format refusé. Utilisez JPG, PNG, WEBP ou PDF.", true);
  showMessage("dashboardMessage", "Téléversement de la preuve…");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
  const path = `${currentUser.id}/${applicationId}/${Date.now()}-${safeName}`;
  const {error:uploadError} = await db.storage.from("afriareach-proofs").upload(path,file,{upsert:false,contentType:file.type});
  if (uploadError) return showMessage("dashboardMessage", uploadError.message, true);
  const {error:updateError} = await db.from("campaign_applications").update({
    status:"submitted",submission_note:"Preuve envoyée.",proof_reference:path,submitted_at:new Date().toISOString()
  }).eq("id",applicationId);
  if (updateError) return showMessage("dashboardMessage", updateError.message, true);
  showMessage("dashboardMessage", "Preuve transmise. Elle sera examinée par l'annonceur.");
  await renderDashboard();
}

async function loadParticipantPayouts() {
  const target = $("myPayouts");
  if (!target) return;
  const {data,error} = await db.from("participant_payouts").select("id,amount,currency,status,marked_paid_at,advertiser_proof_reference").eq("participant_id",currentUser.id).order("created_at",{ascending:false});
  target.innerHTML = error ? '<p class="empty-state">Historique indisponible.</p>' : (data || []).map(p =>
    '<article class="member-item compact"><div><b>' + money(p.amount) + '</b><small>' + escapeHtml(p.status) + '</small></div><div class="inline-actions">' +
    (p.advertiser_proof_reference ? '<button class="mini-button secondary" data-payout-proof-open="' + escapeHtml(p.advertiser_proof_reference) + '">Voir preuve</button>' : '') +
    (p.status === "marked_paid" ? '<button class="mini-button" data-confirm-payout="' + p.id + '">Confirmer reçu</button><button class="mini-button secondary" data-dispute-payout="' + p.id + '">Signaler</button>' : '<span class="status-pill">' + escapeHtml(p.status) + '</span>') +
    '</div></article>'
  ).join("") || '<p class="empty-state">Aucun paiement enregistré.</p>';
  target.querySelectorAll("[data-confirm-payout]").forEach(b => b.addEventListener("click", () => updatePayout(b.dataset.confirmPayout,{status:"confirmed_by_participant",participant_confirmed_at:new Date().toISOString()})));
  target.querySelectorAll("[data-dispute-payout]").forEach(b => b.addEventListener("click", () => updatePayout(b.dataset.disputePayout,{status:"disputed",dispute_note:"Le participant signale ne pas avoir reçu le paiement."})));
  target.querySelectorAll("[data-payout-proof-open]").forEach(b => b.addEventListener("click", () => openProof(b.dataset.payoutProofOpen)));
}

async function updatePayout(id, changes) {
  const {error} = await db.from("participant_payouts").update(changes).eq("id",id);
  if (error) showMessage("dashboardMessage",error.message,true);
  else showMessage("dashboardMessage","Votre réponse a été enregistrée.");
  await renderDashboard();
}

async function renderAdvertiserDashboard(root) {
  const [{data:campaigns,error},{data:settings},{data:feePayments}] = await Promise.all([
    db.from("campaigns").select("*").eq("advertiser_id",currentUser.id).order("created_at",{ascending:false}),
    db.from("platform_settings").select("fee_payment_phone,fee_payment_operator,fee_instructions,commercial_launch_enabled").eq("id",true).maybeSingle(),
    db.from("platform_fee_payments").select("campaign_id,status,created_at").eq("advertiser_id",currentUser.id).order("created_at",{ascending:false})
  ]);
  const feeStatus = new Map();
  (feePayments || []).forEach(f => { if (!feeStatus.has(f.campaign_id)) feeStatus.set(f.campaign_id,f.status); });
  const campaignHtml = (campaigns || []).map(c => {
    let action = '<button class="mini-button secondary" data-view-apps="' + c.id + '">Voir les candidatures</button>';
    if (c.status === "draft") action += settings?.commercial_launch_enabled ? '<button class="mini-button" data-start-fee="' + c.id + '">Continuer</button>' : '<span class="status-pill">En attente de paiement</span>';
    if (c.status === "pending_fee_payment") {
      const status = feeStatus.get(c.id);
      if (!settings?.commercial_launch_enabled) action += '<span class="status-pill">Paiement manuel requis</span>';
      else if (status === "submitted") action += '<span class="status-pill">Vérification en cours</span>';
      else if (settings?.fee_payment_phone) {
        action += '<div class="fee-payment-box"><b>Étape suivante : frais de service</b>' +
          '<p>' + escapeHtml(settings.fee_payment_operator || "Transfert mobile") + ' : <strong>' + escapeHtml(settings.fee_payment_phone) + '</strong></p>' +
          '<p>' + escapeHtml(settings.fee_instructions || "Effectuez le transfert puis joignez la preuve.") + '</p>' +
          '<form data-fee-form="' + c.id + '" class="fee-proof-form"><input name="sender_reference" placeholder="Référence (facultatif)" maxlength="120"><input name="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required><button class="mini-button" type="submit">Envoyer la preuve</button></form></div>';
      } else action += '<span class="empty-state">Coordonnées de paiement indisponibles. Contactez le support.</span>';
    }
    return '<article class="member-item"><div><span class="status-pill">' + escapeHtml(c.status) +
      '</span><h4>' + escapeHtml(c.title) + '</h4><small>Budget : ' +
      money(c.participant_budget) + ' · Frais : ' + money(c.service_fee) +
      '</small><div class="campaign-actions">' + action + '</div></div></article>';
  }).join("");
  root.innerHTML =
    '<div class="advertiser-actions"><button id="showCampaignForm" class="btn btn-primary" type="button">+ Créer une campagne</button></div>' +
    '<form id="campaignForm" class="campaign-form" hidden>' +
    '<h4>Nouvelle campagne</h4>' +
    '<label>Nom de la campagne<input name="title" required minlength="5" maxlength="120" placeholder="Ex. Présentation de mon produit"></label>' +
    '<label>Que souhaitez-vous proposer ?<textarea name="description" required minlength="20" maxlength="3000" placeholder="Expliquez simplement la mission et ce que le participant doit faire."></textarea></label>' +
    '<div class="form-row"><label>Type de campagne<select name="campaign_type"><option value="ad_discovery">Découverte publicitaire</option><option value="survey">Sondage</option><option value="product_test">Test de produit</option><option value="creator_collaboration">Collaboration avec un créateur</option></select></label>' +
    '<label>Plateforme<select name="channel" required><option value="AfriReach">AfriReach</option><option value="TikTok">TikTok</option><option value="Instagram">Instagram</option><option value="Facebook">Facebook</option><option value="YouTube">YouTube</option><option value="WhatsApp">WhatsApp</option><option value="Other">Autre</option></select></label></div>' +
    '<label>Pays<input name="country" value="' + escapeHtml(currentProfile.country || "Togo") + '" required></label>' +
    '<label>Objectif de la campagne<input name="objective" required maxlength="500" placeholder="Quel résultat attendez-vous ?"></label>' +
    '<div class="form-row"><label>Récompense par participant (XOF)<input name="participant_reward" type="number" min="1" step="1" required></label><label>Nombre de participants<input name="participant_slots" type="number" min="1" max="100000" step="1" required></label></div>' +
    '<label class="check-line"><input name="rules_acknowledged" type="checkbox" required> Je confirme que la campagne ne demande pas de faux likes, vues ou abonnements.</label>' +
    '<div class="inline-actions"><button class="mini-button" type="submit">Enregistrer</button><button class="mini-button secondary" id="cancelCampaignForm" type="button">Annuler</button></div>' +
    '<small>Votre campagne sera d’abord enregistrée en brouillon. Les étapes suivantes s’afficheront ensuite.</small></form>' +
    '<h4 class="subheading">Mes campagnes</h4><div class="member-list">' +
    (error ? '<p class="empty-state">Impossible de charger vos campagnes.</p>' : campaignHtml || '<p class="empty-state">Aucune campagne créée.</p>') +
    '</div><div id="campaignApplications"></div>';
  $("showCampaignForm")?.addEventListener("click", () => {
    $("campaignForm").hidden = false;
    $("showCampaignForm").hidden = true;
    $("campaignForm").scrollIntoView({behavior:"smooth",block:"start"});
  });
  $("cancelCampaignForm")?.addEventListener("click", () => {
    $("campaignForm").hidden = true;
    $("showCampaignForm").hidden = false;
  });
  $("campaignForm")?.addEventListener("submit", createCampaign);
  root.querySelectorAll("[data-view-apps]").forEach(b => b.addEventListener("click", () => loadCampaignApplications(b.dataset.viewApps)));
  root.querySelectorAll("[data-start-fee]").forEach(b => b.addEventListener("click", () => startFeePayment(b.dataset.startFee)));
  root.querySelectorAll("[data-fee-form]").forEach(form => form.addEventListener("submit", e => submitFeePayment(e,form.dataset.feeForm)));
}
async function startFeePayment(campaignId) {
  const {error} = await db.from("campaigns").update({status:"pending_fee_payment"}).eq("id",campaignId);
  if (error) showMessage("dashboardMessage",error.message,true);
  else showMessage("dashboardMessage","Étape de paiement ouverte. Suivez les coordonnées affichées pour transmettre la preuve.");
  await renderDashboard();
}

async function submitFeePayment(event,campaignId) {
  event.preventDefault();
  const form = event.currentTarget;
  const file = form.elements.proof.files?.[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) return showMessage("dashboardMessage","Fichier trop volumineux : maximum 5 Mo.",true);
  if (!["image/jpeg","image/png","image/webp","application/pdf"].includes(file.type)) return showMessage("dashboardMessage","Format refusé. Utilisez JPG, PNG, WEBP ou PDF.",true);
  const {data:campaign,error:campaignError} = await db.from("campaigns").select("service_fee").eq("id",campaignId).single();
  if (campaignError) return showMessage("dashboardMessage",campaignError.message,true);
  showMessage("dashboardMessage","Envoi de la preuve de frais…");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
  const path = "fees/" + campaignId + "/" + currentUser.id + "/" + Date.now() + "-" + safeName;
  const {error:uploadError} = await db.storage.from("afriareach-proofs").upload(path,file,{upsert:false,contentType:file.type});
  if (uploadError) return showMessage("dashboardMessage",uploadError.message,true);
  const {error} = await db.from("platform_fee_payments").insert({
    campaign_id:campaignId,advertiser_id:currentUser.id,amount:campaign.service_fee,
    status:"submitted",sender_reference:String(new FormData(form).get("sender_reference") || "").trim() || null,
    proof_reference:path
  });
  if (error) return showMessage("dashboardMessage",error.message,true);
  showMessage("dashboardMessage","Preuve envoyée. La campagne attend la vérification de l’administration.");
  await renderDashboard();
}

async function createCampaign(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = {
    advertiser_id:currentUser.id,
    title:String(form.get("title")).trim(),
    description:String(form.get("description")).trim(),
    campaign_type:form.get("campaign_type"),
    channel:form.get("channel"),
    objective:String(form.get("objective")).trim(),
    country:String(form.get("country")).trim(),
    participant_reward:Number(form.get("participant_reward")),
    participant_slots:Number(form.get("participant_slots")),
    rules_acknowledged:form.get("rules_acknowledged") === "on",
    status:"draft"
  };
  const {error} = await db.from("campaigns").insert(payload);
  if (error) showMessage("dashboardMessage",error.message,true);
  else showMessage("dashboardMessage","Brouillon créé. Les frais sont calculés automatiquement. La campagne reste invisible jusqu'à sa validation.");
  await renderDashboard();
}

async function loadCampaignApplications(campaignId) {
  const panel = $("campaignApplications");
  panel.innerHTML = '<p class="empty-state">Chargement des candidatures…</p>';
  const {data,error} = await db.from("campaign_applications").select("id,participant_id,status,submission_note,proof_reference,applied_at").eq("campaign_id",campaignId).order("applied_at",{ascending:false});
  if (error) return panel.innerHTML = '<p class="empty-state">Erreur : ' + escapeHtml(error.message) + '</p>';
  panel.innerHTML = '<h4 class="subheading">Candidatures reçues</h4>' + ((data || []).map(a => `
    <article class="member-item compact"><div><b>Participant ${escapeHtml(a.participant_id.slice(0,8))}</b><small>Statut : ${escapeHtml(a.status)}</small></div>
    <div class="inline-actions">${a.proof_reference ? '<button class="mini-button secondary" data-proof-open="' + escapeHtml(a.proof_reference) + '">Voir preuve</button>' : ''}
    ${a.status === "applied" ? '<button class="mini-button" data-review="' + a.id + '" data-status="accepted">Accepter</button><button class="mini-button secondary" data-review="' + a.id + '" data-status="rejected">Refuser</button>' : ''}
    ${a.status === "submitted" ? '<button class="mini-button" data-review="' + a.id + '" data-status="approved">Valider la mission</button><button class="mini-button secondary" data-review="' + a.id + '" data-status="rejected">Refuser la preuve</button>' : ''}
    ${a.status === "approved" ? '<button class="mini-button" data-create-payout="' + a.id + '" data-campaign="' + campaignId + '" data-participant="' + a.participant_id + '">Créer paiement direct</button>' : ''}
    </div></article>`).join("") || '<p class="empty-state">Aucune candidature.</p>');
  panel.querySelectorAll("[data-review]").forEach(b => b.addEventListener("click", () => reviewApplication(b.dataset.review,b.dataset.status,campaignId)));
  panel.querySelectorAll("[data-proof-open]").forEach(b => b.addEventListener("click", () => openProof(b.dataset.proofOpen)));
  panel.querySelectorAll("[data-create-payout]").forEach(b => b.addEventListener("click", () => createPayout(b.dataset.createPayout,campaignId,b.dataset.participant)));
}

async function submitPayoutProof(event,id) {
  event.preventDefault();
  const file = event.currentTarget.elements.proof.files?.[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) return showMessage("dashboardMessage","Fichier trop volumineux : maximum 5 Mo.",true);
  if (!["image/jpeg","image/png","image/webp","application/pdf"].includes(file.type)) return showMessage("dashboardMessage","Format refusé. Utilisez JPG, PNG, WEBP ou PDF.",true);
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
  const path = "payouts/" + id + "/" + currentUser.id + "/" + Date.now() + "-" + safeName;
  const {error:uploadError} = await db.storage.from("afriareach-proofs").upload(path,file,{upsert:false,contentType:file.type});
  if (uploadError) return showMessage("dashboardMessage",uploadError.message,true);
  const {error} = await db.from("participant_payouts").update({
    status:"marked_paid",marked_paid_at:new Date().toISOString(),advertiser_proof_reference:path
  }).eq("id",id);
  if (error) return showMessage("dashboardMessage",error.message,true);
  showMessage("dashboardMessage","Preuve de transfert envoyée. Le participant doit confirmer la réception.");
  await renderDashboard();
}

async function reviewApplication(id,status,campaignId) {
  const {error} = await db.from("campaign_applications").update({status,reviewed_at:new Date().toISOString()}).eq("id",id);
  if (error) showMessage("dashboardMessage",error.message,true);
  else showMessage("dashboardMessage","Candidature mise à jour.");
  await loadCampaignApplications(campaignId);
}

async function openProof(path) {
  const {data,error} = await db.storage.from("afriareach-proofs").createSignedUrl(path,120);
  if (error) return showMessage("dashboardMessage",error.message,true);
  window.open(data.signedUrl,"_blank","noopener");
}

async function createPayout(applicationId,campaignId,participantId) {
  const {data:campaign,error:campaignError} = await db.from("campaigns").select("participant_reward").eq("id",campaignId).single();
  if (campaignError) return showMessage("dashboardMessage",campaignError.message,true);
  const {error} = await db.from("participant_payouts").insert({
    application_id:applicationId,campaign_id:campaignId,advertiser_id:currentUser.id,
    participant_id:participantId,amount:campaign.participant_reward,status:"awaiting_advertiser_payment"
  });
  if (error) showMessage("dashboardMessage",error.message,true);
  else showMessage("dashboardMessage","Paiement créé. Effectuez le transfert directement au participant, puis marquez-le comme payé.");
  await renderDashboard();
}

async function renderAdminDashboard(root) {
  const [{data:campaigns},{data:fees},{data:settings},{data:profiles}] = await Promise.all([
    db.from("campaigns").select("*").order("created_at",{ascending:false}).limit(50),
    db.from("platform_fee_payments").select("*").order("created_at",{ascending:false}).limit(50),
    db.from("platform_settings").select("*").eq("id",true).maybeSingle(),
    db.from("profiles").select("id,display_name,country,account_type,requested_account_type,created_at").order("created_at",{ascending:false}).limit(100)
  ]);
  root.innerHTML =
    '<div class="member-summary"><b>Administration AfriReach</b><span>Modération et vérification</span></div>' +
    '<p class="empty-state">Inscriptions ouvertes · Paiement manuel par TMoney/Flooz avec preuve et validation. Carte bancaire et autres options : bientôt disponibles.</p>' +
    '<form id="settingsForm" class="campaign-form"><h4>Coordonnées de paiement et de support</h4>' +
    '<label>Numéro de réception des frais<input name="fee_payment_phone" value="' + escapeHtml(settings?.fee_payment_phone || "") + '" placeholder="Numéro officiel AfriReach"></label>' +
    '<label>Opérateur<input name="fee_payment_operator" value="' + escapeHtml(settings?.fee_payment_operator || "") + '" placeholder="Flooz, TMoney, banque…"></label>' +
    '<label>Instructions de paiement<textarea name="fee_instructions" placeholder="Nom du bénéficiaire et consignes">' + escapeHtml(settings?.fee_instructions || "") + '</textarea></label>' +
    '<p class="empty-state">Moyens actifs : TMoney et Flooz par transfert direct. Moyens inactifs : carte bancaire, Wave et autres intégrations — activation ultérieure.</p>' +
    '<label>E-mail support<input name="support_email" type="email" value="' + escapeHtml(settings?.support_email || "") + '" placeholder="support@exemple.com"></label>' +
    '<label>Téléphone support<input name="support_phone" value="' + escapeHtml(settings?.support_phone || "") + '" placeholder="Contact support"></label>' +
    '<button class="mini-button" type="submit">Enregistrer les coordonnées</button></form>' +
    '<h4 class="subheading">Comptes annonceurs</h4><div class="member-list">' +
    ((profiles || []).map(p => '<article class="member-item compact"><div><b>' + escapeHtml(p.display_name) + '</b><small>' +
      escapeHtml(p.country) + ' · ' + escapeHtml(p.account_type) + (p.requested_account_type === "advertiser" && p.account_type !== "advertiser" ? ' · Demande annonceur' : '') + ' · ' + escapeHtml(p.id.slice(0,8)) +
      '</small></div>' + (p.account_type === "advertiser" ? '<span class="status-pill">Annonceur actif</span>' :
      '<button class="mini-button" data-assign-advertiser="' + p.id + '">Activer annonceur</button>') + '</article>').join("") ||
      '<p class="empty-state">Aucun compte.</p>') + '</div>' +
    '<h4 class="subheading">Campagnes à examiner</h4><div class="member-list">' +
    ((campaigns || []).map(c => '<article class="member-item compact"><div><b>' + escapeHtml(c.title) + '</b><small>' +
      escapeHtml(c.status) + ' · Frais : ' + money(c.service_fee) + '</small></div><div class="inline-actions">' +
      (c.status === "pending_review" ? '<button class="mini-button" data-campaign-status="' + c.id + '" data-status="active">Activer</button>' : '') +
      (["draft","pending_fee_payment","pending_review"].includes(c.status) ? '<button class="mini-button secondary" data-campaign-status="' + c.id + '" data-status="rejected">Rejeter</button>' : '') +
      '</div></article>').join("") || '<p class="empty-state">Aucune campagne.</p>') + '</div>' +
    '<h4 class="subheading">Preuves de frais de service</h4><div class="member-list">' +
    ((fees || []).map(f => '<article class="member-item compact"><div><b>' + money(f.amount) + '</b><small>' +
      escapeHtml(f.status) + ' · Campagne ' + escapeHtml(f.campaign_id.slice(0,8)) + '</small></div><div class="inline-actions">' +
      (f.proof_reference ? '<button class="mini-button secondary" data-proof-open="' + escapeHtml(f.proof_reference) + '">Voir preuve</button>' : '') +
      (f.status === "submitted" ? '<button class="mini-button" data-fee="' + f.id + '" data-fee-status="approved">Approuver</button><button class="mini-button secondary" data-fee="' + f.id + '" data-fee-status="rejected">Refuser</button>' : '') +
      '</div></article>').join("") || '<p class="empty-state">Aucune preuve de paiement reçue.</p>') + '</div>';
  $("settingsForm")?.addEventListener("submit",savePlatformSettings);
  root.querySelectorAll("[data-assign-advertiser]").forEach(b => b.addEventListener("click", () => assignAdvertiser(b.dataset.assignAdvertiser)));
  root.querySelectorAll("[data-campaign-status]").forEach(b => b.addEventListener("click", () => updateCampaignStatus(b.dataset.campaignStatus,b.dataset.status)));
  root.querySelectorAll("[data-fee]").forEach(b => b.addEventListener("click", () => reviewFee(b.dataset.fee,b.dataset.feeStatus)));
  root.querySelectorAll("[data-proof-open]").forEach(b => b.addEventListener("click", () => openProof(b.dataset.proofOpen)));
}

async function assignAdvertiser(userId) {
  const {error} = await db.from("profiles").update({account_type:"advertiser",updated_at:new Date().toISOString()}).eq("id",userId);
  if (error) showMessage("dashboardMessage",error.message,true);
  else showMessage("dashboardMessage","Le compte a été activé comme annonceur.");
  await renderDashboard();
}

async function savePlatformSettings(event) {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const {error} = await db.from("platform_settings").update({
    fee_payment_phone:String(data.get("fee_payment_phone") || "").trim() || null,
    fee_payment_operator:String(data.get("fee_payment_operator") || "").trim() || null,
    fee_instructions:String(data.get("fee_instructions") || "").trim() || null,
    support_email:String(data.get("support_email") || "").trim() || null,
    support_phone:String(data.get("support_phone") || "").trim() || null,
    updated_at:new Date().toISOString()
  }).eq("id",true);
  if (error) showMessage("dashboardMessage",error.message,true);
  else showMessage("dashboardMessage","Coordonnées enregistrées.");
  await renderDashboard();
}

async function updateCampaignStatus(id,status) {
  const {error} = await db.from("campaigns").update({status}).eq("id",id);
  if (error) showMessage("dashboardMessage",error.message,true);
  else showMessage("dashboardMessage","Statut de campagne mis à jour.");
  await renderDashboard();
}

async function reviewFee(id,status) {
  const {error} = await db.from("platform_fee_payments").update({status,reviewed_by:currentUser.id,reviewed_at:new Date().toISOString()}).eq("id",id);
  if (error) return showMessage("dashboardMessage",error.message,true);
  if (status === "approved") {
    const {data:fee} = await db.from("platform_fee_payments").select("campaign_id").eq("id",id).single();
    if (fee) await db.from("campaigns").update({status:"pending_review"}).eq("id",fee.campaign_id);
  }
  showMessage("dashboardMessage","Décision enregistrée.");
  await renderDashboard();
}

$("signOutBtn")?.addEventListener("click", async () => {
  await db.auth.signOut();
  currentUser = null;
  currentProfile = null;
  $("memberDashboard").hidden = true;
  $("espace-membre").hidden = true;
  document.querySelector(".role-home")?.removeAttribute("hidden");
  $("authCard").hidden = false;
  setAuthMode(SIGNUPS_OPEN ? "signup" : "signin");
  document.querySelector(".role-home")?.scrollIntoView({behavior:"smooth",block:"start"});
  showMessage("authMessage","Vous êtes déconnecté.");
});

if (db) {
  db.auth.onAuthStateChange((_event, session) => {
    if (session?.user) setTimeout(() => loadMemberArea(),0);
    else {
      currentUser = null;
      currentProfile = null;
      document.querySelector(".role-home")?.removeAttribute("hidden");
      if ($("memberDashboard")) $("memberDashboard").hidden = true;
      if ($("authCard")) $("authCard").hidden = false;
      if ($("espace-membre")) $("espace-membre").hidden = true;
    }
  });
  loadMemberArea().catch(error => showMessage("authMessage",error.message,true));
} else {
  showMessage("authMessage","Service de connexion indisponible. Vérifiez votre connexion Internet.",true);
}

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}