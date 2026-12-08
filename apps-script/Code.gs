/**
 * DACSA — Captura de leads del sitio web
 *
 * Qué hace:
 *   1. Recibe los datos del formulario (Home y Contacto).
 *   2. Los guarda como una fila nueva en la hoja "Leads" de este Google Sheets
 *      (se puede descargar como Excel: Archivo > Descargar > Microsoft Excel).
 *   3. Envía un correo de aviso con los datos del lead.
 *
 * Instalación: ver README.md del proyecto, sección "Formulario de leads".
 */

// ===================== CONFIGURACIÓN =====================
const CONFIG = {
  // Correo(s) que reciben cada lead. Separar varios con coma.
  // PRUEBAS: marco.flores@mocion.mx. Al publicar, cambiar a "viridiana.nieto@masp.mx".
  NOTIFY_TO: "marco.flores@mocion.mx",
  // Nombre de la pestaña donde se guardan los leads.
  SHEET_NAME: "Leads",
  // Asunto del correo.
  SUBJECT_PREFIX: "Nuevo lead sitio DACSA",
  // Zona horaria para la fecha del registro.
  TIMEZONE: "America/Mexico_City",
};

const COLUMNS = [
  ["fecha", "Fecha"],
  ["nombre", "Nombre"],
  ["apellidos", "Apellidos"],
  ["email", "Email"],
  ["telefono", "Teléfono"],
  ["empresa", "Empresa"],
  ["servicio", "Servicio de interés"],
  ["acepta_privacidad", "Aceptó aviso de privacidad"],
  ["origen", "Formulario"],
  ["url", "URL"],
];
// =========================================================

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const p = (e && e.parameter) || {};

    // Trampa anti-spam: los bots suelen llenar este campo oculto.
    if (p.website) return json_({ ok: true });

    const lead = {};
    COLUMNS.forEach(([key]) => (lead[key] = clean_(p[key])));
    lead.fecha = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, "yyyy-MM-dd HH:mm:ss");

    const missing = ["nombre", "apellidos", "email", "telefono", "empresa", "servicio"].filter((k) => !lead[k]);
    if (missing.length) return json_({ ok: false, error: "Faltan campos: " + missing.join(", ") });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email)) return json_({ ok: false, error: "Email inválido" });
    if (lead.acepta_privacidad !== "Sí") return json_({ ok: false, error: "Debe aceptar el aviso de privacidad" });

    lock.waitLock(10000);
    const sheet = getSheet_();
    sheet.appendRow(COLUMNS.map(([key]) => safeCell_(lead[key])));
    lock.releaseLock();

    sendEmail_(lead);
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: "Error interno" });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

// Permite abrir la URL del Web App en el navegador para comprobar que está activo.
function doGet() {
  return json_({ ok: true, service: "DACSA leads" });
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(COLUMNS.map(([, label]) => label));
    sheet.getRange(1, 1, 1, COLUMNS.length).setFontWeight("bold").setBackground("#1b3461").setFontColor("#ffffff");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function sendEmail_(lead) {
  const rows = COLUMNS.map(([key, label]) =>
    `<tr><td style="padding:6px 12px;background:#f2f4f8;font-weight:bold">${label}</td>` +
    `<td style="padding:6px 12px">${escape_(lead[key])}</td></tr>`
  ).join("");

  const html =
    `<p>Se recibió un nuevo lead desde el sitio web de DACSA:</p>` +
    `<table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${rows}</table>` +
    `<p style="color:#666;font-size:12px">También quedó registrado en la hoja "${CONFIG.SHEET_NAME}": ` +
    `${SpreadsheetApp.getActiveSpreadsheet().getUrl()}</p>`;

  MailApp.sendEmail({
    to: CONFIG.NOTIFY_TO,
    subject: `${CONFIG.SUBJECT_PREFIX}: ${lead.nombre} ${lead.apellidos} (${lead.empresa})`,
    htmlBody: html,
    replyTo: lead.email,
    name: "Sitio web DACSA",
  });
}

/** Ejecuta esta función una vez desde el editor para autorizar permisos y probar el envío. */
function probarEnvio() {
  const fake = {
    parameter: {
      nombre: "Prueba", apellidos: "Sitio", email: "prueba@example.com", telefono: "5500000000",
      empresa: "Empresa de prueba", servicio: "Promotoría Comercial", acepta_privacidad: "Sí",
      origen: "Prueba manual", url: "",
    },
  };
  Logger.log(doPost(fake).getContent());
}

function clean_(v) {
  return String(v == null ? "" : v).trim().slice(0, 500);
}

// Evita que Sheets interprete el valor como fórmula (y conserva el "+" de los teléfonos).
function safeCell_(s) {
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function escape_(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
