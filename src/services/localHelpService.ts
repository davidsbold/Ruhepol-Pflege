import {
  CallLogItem,
  CareProfile,
  ContactedLocalServiceEntry,
  ContactedLocalServiceStatus,
  DocumentItem,
  LocalHelpCategoryId,
} from '../utils/careLogic';

export interface LocalHelpCategoryMeta {
  id: LocalHelpCategoryId;
  title: string;
  shortTitle: string;
  searchTerm: string;
  budgetBadge: string;
  budgetExplanation: string;
  sgbReference: string;
  checklistQuestions: string[];
}

export const LOCAL_HELP_CATEGORIES: Record<LocalHelpCategoryId, LocalHelpCategoryMeta> = {
  alltagshilfe: {
    id: 'alltagshilfe',
    title: 'Alltagshilfe & Haushalt',
    shortTitle: 'Alltagshilfe',
    searchTerm: 'Alltagshilfe Seniorenbetreuung',
    budgetBadge: '131 € Entlastungsbetrag (§ 45b SGB XI)',
    budgetExplanation:
      'Abrechnung über den monatlichen Entlastungsbetrag (131 €/Monat ab Pflegegrad 1) sowie ab Pflegegrad 2 über den 40 %-Umwandlungsanspruch (§ 45a Abs. 4 SGB XI).',
    sgbReference: '§ 45b & § 45a Abs. 4 SGB XI',
    checklistQuestions: [
      'Haben Sie aktuell freie Kapazitäten für Unterstützung im Haushalt / Alltagsbegleitung in unserer PLZ?',
      'Sind Sie nach bayerischem Landesrecht anerkannt, sodass wir über den 131-€-Entlastungsbetrag (§ 45b SGB XI) abrechnen können?',
      'Können Sie direkt mit der Pflegekasse abrechnen (Abtretungserklärung) oder erhalten wir eine Rechnung zur Erstattung?',
      'Wie hoch ist Ihr Stundensatz inklusive eventueller Anfahrtspauschale?',
    ],
  },
  pflegedienst: {
    id: 'pflegedienst',
    title: 'Ambulanter Pflegedienst',
    shortTitle: 'Pflegedienst',
    searchTerm: 'Ambulanter Pflegedienst',
    budgetBadge: 'Pflegesachleistungen (§ 36 SGB XI)',
    budgetExplanation:
      'Direkte Abrechnung über Pflegesachleistungen ab Pflegegrad 2 (PG 2: 796 €, PG 3: 1.497 €, PG 4: 1.859 €, PG 5: 2.299 €) – kombinierbar mit anteiligem Pflegegeld (§ 38 SGB XI).',
    sgbReference: '§ 36, § 37 Abs. 3 & § 38 SGB XI',
    checklistQuestions: [
      'Haben Sie aktuell freie Kapazitäten für regelmäßige Einsätze (z. B. Körperpflege oder Medikamentengabe) in unserer PLZ?',
      'Können wir einen unverbindlichen Erstbesuch zu Hause vereinbaren, um einen transparenten Kostenvoranschlag zu erstellen?',
      'Wie funktioniert die Kombinationsleistung (§ 38 SGB XI), damit unser restliches Pflegegeld anteilig erhalten bleibt?',
      'Führen Sie auch die verpflichtenden Beratungsbesuche nach § 37 Abs. 3 SGB XI bei reinem Pflegegeld-Bezug durch?',
    ],
  },
  tagespflege: {
    id: 'tagespflege',
    title: 'Tagespflege & Auszeit',
    shortTitle: 'Tagespflege',
    searchTerm: 'Tagespflege Senioren',
    budgetBadge: 'Tagespflege (§ 41) & 3.539 € Entlastungsbudget',
    budgetExplanation:
      'eigenes Tagespflege-Budget ab Pflegegrad 2 (§ 41 SGB XI) zusätzlich zu 100 % Pflegegeld – plus bis zu 3.539 €/Jahr für Verhinderungs- und Kurzzeitpflege (§ 42a SGB XI).',
    sgbReference: '§ 41 & § 42a SGB XI',
    checklistQuestions: [
      'Haben Sie freie Plätze an 1 bis 3 Tagen pro Woche und bieten Sie einen kostenlosen Schnuppertag an?',
      'Ist ein Fahrdienst (Abholung zu Hause und Rückfahrt am Nachmittag) im Einzugsgebiet unserer PLZ vorhanden?',
      'Wie hoch ist der Eigenanteil für Unterkunft und Verpflegung, und kann dieser über den 131-€-Entlastungsbetrag gedeckt werden?',
      'Bleibt unser monatliches Pflegegeld bei Nutzung der Tagespflege (§ 41 SGB XI) vollständig zu 100 % erhalten?',
    ],
  },
  pflegeberatung: {
    id: 'pflegeberatung',
    title: 'Pflegestützpunkt & Beratung',
    shortTitle: 'Pflegestützpunkt',
    searchTerm: 'Pflegestützpunkt Pflegeberatung',
    budgetBadge: 'Kostenfrei (§ 7a SGB XI)',
    budgetExplanation:
      'Gesetzlicher Anspruch auf kostenlose, neutrale Pflegeberatung und individuelles Case Management (§ 7a SGB XI) durch Pflegestützpunkte und Pflegekassen.',
    sgbReference: '§ 7a SGB XI',
    checklistQuestions: [
      'Wann ist ein zeitnaher, kostenfreier Beratungstermin (telefonisch, vor Ort oder als Hausbesuch) möglich?',
      'Haben Sie eine aktuelle Liste anerkannter Nachbarschaftshelfer und Alltagsbegleiter in unserem Landkreis / unserer PLZ?',
      'Unterstützen Sie uns beim Ausfüllen von Anträgen (z. B. Wohnumfeldverbesserung bis 4.180 € oder Landespflegegeld Bayern)?',
      'Können Sie gemeinsam mit uns einen individuellen Versorgungsplan nach § 7a SGB XI erstellen?',
    ],
  },
};

export interface MapsGroundingChunk {
  maps?: {
    uri?: string;
    title?: string;
  };
}

export interface LocalServiceHit {
  id: string;
  name: string;
  address: string;
  phone: string | null;
  rating: string | null;
  focusSummary: string;
  mapsUrl: string;
  category: LocalHelpCategoryId;
  plz: string;
  sourceType: 'grounding_item' | 'grounding_chunk' | 'manual_entry';
}

export interface LocalHelpSearchResult {
  plz: string;
  category: LocalHelpCategoryId;
  searchTerm: string;
  services: LocalServiceHit[];
  embedMapUrl: string;
  directMapsSearchUrl: string;
  isFallbackMode: boolean;
  fallbackMessage: string | null;
}

const PLZ_REGEX = /^\d{5}$/;

/**
 * Extrahiert eine 5-stellige deutsche Postleitzahl aus dem Profil-Feld `postalCodeCity`
 * (z. B. "[80331 Musterort in Bayern]" -> "80331").
 */
export function extractPlzFromProfile(postalCodeCity?: string): string {
  if (!postalCodeCity || typeof postalCodeCity !== 'string') return '80331';
  const match = postalCodeCity.match(/\b(\d{5})\b/);
  return match ? match[1] : '80331';
}

/**
 * Art. 9 DSGVO Datenschutz-Wächter für die Google-Maps-Suche:
 * Stellt sicher, dass AUSSCHLIESSLICH eine 5-stellige PLZ und eine neutrale Kategorie-ID
 * übergeben werden und niemals Name, Pflegegrad oder Gesundheitsdaten übertragen werden.
 */
export function assertPlzSearchPrivacy(
  plz: string,
  category: LocalHelpCategoryId
): { cleanPlz: string; searchTerm: string } {
  const cleanPlz = (plz || '').trim();
  if (!PLZ_REGEX.test(cleanPlz)) {
    throw new Error('Bitte gib eine gültige 5-stellige Postleitzahl ein (z. B. 80331).');
  }
  const categoryMeta = LOCAL_HELP_CATEGORIES[category];
  if (!categoryMeta) {
    throw new Error('Unbekannte Hilfekategorie.');
  }
  return {
    cleanPlz,
    searchTerm: categoryMeta.searchTerm,
  };
}

export function buildGoogleMapsEmbedUrl(plz: string, searchTerm: string): string {
  const query = `${searchTerm} ${plz} Deutschland`.trim();
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
}

export function buildGoogleMapsDirectSearchUrl(plz: string, searchTerm: string): string {
  const query = `${searchTerm} ${plz} Deutschland`.trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function buildGoogleMapsProviderFallbackUrl(
  name: string,
  address: string,
  plz: string
): string {
  const query = [name, address, plz, 'Deutschland']
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(' ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/**
 * Baut den neutralen Prompt für `gemini-2.5-flash` mit `tools: [{ googleMaps: {} }]`.
 * Hinweis: Mit Google Maps Grounding sind responseMimeType und responseSchema NICHT erlaubt.
 */
export function buildGoogleMapsGroundingPrompt(plz: string, searchTerm: string): string {
  return `Suche über Google Maps maximal 3 echte, seriöse Anlaufstellen für "${searchTerm}" in oder nahe der Postleitzahl ${plz} in Deutschland.

WICHTIGE REGELN:
1. Gib maximal 3 reale Anbieter zurück.
2. Erfinde NIEMALS Telefonnummern. Wenn in Google Maps keine echte Telefonnummer hinterlegt ist, schreibe exakt "In Google Maps ansehen".
3. Antworte AUSSCHLIESSLICH im folgenden maschinenlesbaren Zeilenformat (eine Zeile pro Anbieter, getrennt durch " | "):
ITEM | Name | Adresse | Telefon (oder "In Google Maps ansehen") | Bewertung (z. B. "4,7" oder "") | Kurzer Schwerpunkt (max. 10 Wörter)`;
}

/**
 * Prüft, ob ein Telefon-String aus der Antwort eine echte, anrufbare Telefonnummer ist.
 * Erfundene Platzhalter oder Hinweise wie "In Google Maps ansehen" werden zu `null` normalisiert,
 * damit im UI niemals erfundene Nummern stehen.
 */
export function sanitizeGroundingPhone(rawPhone?: string | null): string | null {
  if (!rawPhone || typeof rawPhone !== 'string') return null;
  const trimmed = rawPhone.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (
    lower.includes('google maps') ||
    lower.includes('nicht angegeben') ||
    lower.includes('keine') ||
    lower.includes('unbekannt') ||
    lower.includes('n/a') ||
    lower.includes('prüfen') ||
    lower.includes('ansehen') ||
    lower.includes('muster') ||
    lower.includes('beispiel') ||
    lower.includes('xxx') ||
    lower === '-' ||
    lower === '—'
  ) {
    return null;
  }

  const digitsOnly = trimmed.replace(/\D/g, '');
  // Eine echte deutsche Festnetz-/Mobilnummer hat mindestens 6 Ziffern und besteht nicht aus 123456 / 000000
  if (digitsOnly.length < 6 || digitsOnly.length > 16) {
    return null;
  }
  if (/^(012345|123456|000000|999999|111111)/.test(digitsOnly)) {
    return null;
  }

  return trimmed;
}

export function sanitizeGroundingRating(rawRating?: string | null): string | null {
  if (!rawRating || typeof rawRating !== 'string') return null;
  const cleaned = rawRating.trim().replace('.', ',');
  const match = cleaned.match(/^([1-5](?:,\d)?)/);
  return match ? match[1] : null;
}

function normalizeTitleForMatching(value: string): string {
  return (value || '')
    .toLowerCase()
    .replace(/[^a-z0-9äöüß]/g, '')
    .trim();
}

/**
 * Parst die `ITEM | Name | Adresse | Telefon | Bewertung | Schwerpunkt`-Zeilen aus `gemini-2.5-flash`
 * und verknüpft jeden Treffer mit den echten `groundingChunks` (`chunk.maps?.uri` und `chunk.maps?.title`).
 * Falls `groundingChunks` weitere echte Maps-Treffer enthält, werden diese bis maximal 3 Karten ergänzt.
 */
export function parseMapsGroundingItems(
  rawText: string,
  groundingChunks: MapsGroundingChunk[] | undefined,
  plz: string,
  category: LocalHelpCategoryId
): LocalServiceHit[] {
  const categoryMeta = LOCAL_HELP_CATEGORIES[category] || LOCAL_HELP_CATEGORIES.alltagshilfe;
  const validChunks: Array<{ title: string; uri: string; used: boolean }> = [];

  if (Array.isArray(groundingChunks)) {
    const seenUris = new Set<string>();
    for (const chunk of groundingChunks) {
      const uri = chunk?.maps?.uri?.trim();
      const title = chunk?.maps?.title?.trim();
      if (uri && /^https?:\/\//i.test(uri) && !seenUris.has(uri)) {
        seenUris.add(uri);
        validChunks.push({
          title: title || `${categoryMeta.shortTitle} (${plz})`,
          uri,
          used: false,
        });
      }
    }
  }

  const lines = (rawText || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const results: LocalServiceHit[] = [];

  for (const line of lines) {
    if (results.length >= 3) break;

    const cleanedLine = line.replace(/^[-*•\d.)\s]+/, '').trim();
    if (!cleanedLine.toUpperCase().startsWith('ITEM')) continue;

    const parts = cleanedLine.split('|').map((p) => p.trim());
    if (parts.length < 3) continue;

    const rawName = (parts[1] || '').replace(/\*\*/g, '').trim();
    const rawAddress = (parts[2] || '').replace(/\*\*/g, '').trim();
    const rawPhone = parts[3] || '';
    const rawRating = parts[4] || '';
    const rawFocus = (parts[5] || '').replace(/\*\*/g, '').trim();

    if (!rawName) continue;

    const normName = normalizeTitleForMatching(rawName);
    let matchedChunk = validChunks.find(
      (c) =>
        !c.used &&
        normName.length >= 3 &&
        (normalizeTitleForMatching(c.title).includes(normName) ||
          normName.includes(normalizeTitleForMatching(c.title)))
    );

    if (!matchedChunk) {
      matchedChunk = validChunks.find((c) => !c.used);
    }

    if (matchedChunk) {
      matchedChunk.used = true;
    }

    const mapsUrl =
      matchedChunk?.uri ||
      buildGoogleMapsProviderFallbackUrl(rawName, rawAddress || `PLZ ${plz}`, plz);

    const focusWords = (rawFocus || categoryMeta.shortTitle).split(/\s+/).slice(0, 10).join(' ');

    results.push({
      id: `maps-hit-${plz}-${category}-${results.length + 1}`,
      name: rawName,
      address: rawAddress || `Raum PLZ ${plz}`,
      phone: sanitizeGroundingPhone(rawPhone),
      rating: sanitizeGroundingRating(rawRating),
      focusSummary: focusWords || categoryMeta.shortTitle,
      mapsUrl,
      category,
      plz,
      sourceType: 'grounding_item',
    });
  }

  // Wenn weniger als 3 ITEM-Zeilen geparst wurden, aber echte groundingChunks vorliegen,
  // nutzen wir deren reale Titel und chunk.maps.uri-Links als sichere Quelle.
  for (const chunk of validChunks) {
    if (results.length >= 3) break;
    if (chunk.used) continue;

    chunk.used = true;
    results.push({
      id: `maps-chunk-${plz}-${category}-${results.length + 1}`,
      name: chunk.title,
      address: `PLZ-Bereich ${plz} (Adresse in Google Maps hinterlegt)`,
      phone: null,
      rating: null,
      focusSummary: categoryMeta.title,
      mapsUrl: chunk.uri,
      category,
      plz,
      sourceType: 'grounding_chunk',
    });
  }

  return results.slice(0, 3);
}

const CALM_FALLBACK_MESSAGE =
  'Die automatische Vorauswahl macht gerade eine kurze Pause – du kannst Anbieter direkt auf der Karte ansehen und hier übernehmen.';

function waitDelay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface FindLocalServicesOptions {
  isMedicalDeviceZone?: boolean;
  retryDelayMs?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Sucht echte lokale Hilfsdienste über Google Maps Grounding (`gemini-2.5-flash` + `tools: [{ googleMaps: {} }]`).
 * - Art. 9 DSGVO: Überträgt ausschließlich die 5-stellige PLZ und die neutrale Kategorie.
 * - Bei HTTP 429 erfolgt ein einmaliger stiller Retry nach 2 Sekunden.
 * - Bei anhaltendem 429, Netzwerkfehler oder 0 Treffern wird niemals rohes JSON geworfen,
 *   sondern ein ausfallsicherer Fallback-Zustand für die 2-Klick-Karte und manuelle Übernahme geliefert.
 */
export async function findLocalServicesByPlz(
  plz: string,
  category: LocalHelpCategoryId,
  options?: FindLocalServicesOptions
): Promise<LocalHelpSearchResult> {
  if (options?.isMedicalDeviceZone) {
    throw new Error(
      'Regulatorische KI-Firewall (DiGA/MDR): Im Bereich „Selbstfürsorge“ sind Aufrufe an externe KI-Dienste gesperrt.'
    );
  }

  const { cleanPlz, searchTerm } = assertPlzSearchPrivacy(plz, category);
  const embedMapUrl = buildGoogleMapsEmbedUrl(cleanPlz, searchTerm);
  const directMapsSearchUrl = buildGoogleMapsDirectSearchUrl(cleanPlz, searchTerm);
  const fetchFn = options?.fetchImpl || fetch;
  const retryDelayMs = typeof options?.retryDelayMs === 'number' ? options.retryDelayMs : 2000;

  // Strikter Datenschutz-Payload: Nur plz und category
  const privacySafePayload = {
    plz: cleanPlz,
    category,
  };

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetchFn('/api/local-help/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(privacySafePayload),
      });

      if (response.status === 429 && attempt === 0) {
        await waitDelay(retryDelayMs);
        continue;
      }

      if (!response.ok) {
        return {
          plz: cleanPlz,
          category,
          searchTerm,
          services: [],
          embedMapUrl,
          directMapsSearchUrl,
          isFallbackMode: true,
          fallbackMessage: CALM_FALLBACK_MESSAGE,
        };
      }

      const data = (await response.json()) as {
        services?: LocalServiceHit[];
        rawText?: string;
        groundingChunks?: MapsGroundingChunk[];
      };

      const services = Array.isArray(data.services)
        ? data.services.slice(0, 3)
        : parseMapsGroundingItems(data.rawText || '', data.groundingChunks, cleanPlz, category);

      if (services.length === 0) {
        return {
          plz: cleanPlz,
          category,
          searchTerm,
          services: [],
          embedMapUrl,
          directMapsSearchUrl,
          isFallbackMode: true,
          fallbackMessage: CALM_FALLBACK_MESSAGE,
        };
      }

      return {
        plz: cleanPlz,
        category,
        searchTerm,
        services,
        embedMapUrl,
        directMapsSearchUrl,
        isFallbackMode: false,
        fallbackMessage: null,
      };
    } catch {
      if (attempt === 0) {
        return {
          plz: cleanPlz,
          category,
          searchTerm,
          services: [],
          embedMapUrl,
          directMapsSearchUrl,
          isFallbackMode: true,
          fallbackMessage: CALM_FALLBACK_MESSAGE,
        };
      }
    }
  }

  return {
    plz: cleanPlz,
    category,
    searchTerm,
    services: [],
    embedMapUrl,
    directMapsSearchUrl,
    isFallbackMode: true,
    fallbackMessage: CALM_FALLBACK_MESSAGE,
  };
}

/**
 * Erzeugt einen manuellen Anbieter-Eintrag (z. B. aus der 2-Klick-Karte),
 * damit Schritt 4 (Checkliste & Speichern in Fach 5) immer zu 100 % nutzbar bleibt.
 */
export function createManualLocalServiceHit(params: {
  name: string;
  address?: string;
  phone?: string;
  plz: string;
  category: LocalHelpCategoryId;
}): LocalServiceHit {
  const cleanName = params.name.trim() || 'Ausgewählter Dienst vor Ort';
  const cleanAddress = (params.address || '').trim() || `PLZ ${params.plz}`;
  const cleanPhone = (params.phone || '').trim() || null;
  const categoryMeta = LOCAL_HELP_CATEGORIES[params.category] || LOCAL_HELP_CATEGORIES.alltagshilfe;

  return {
    id: `manual-service-${Date.now()}`,
    name: cleanName,
    address: cleanAddress,
    phone: cleanPhone,
    rating: null,
    focusSummary: categoryMeta.title,
    mapsUrl: buildGoogleMapsProviderFallbackUrl(cleanName, cleanAddress, params.plz),
    category: params.category,
    plz: params.plz,
    sourceType: 'manual_entry',
  };
}

/**
 * Erstellt eine ruhige, sofort kopierbare E-Mail-Vorlage für Schritt 4 (ohne unnötige Gesundheitsdaten).
 */
export function buildLocalServiceEmailTemplate(params: {
  serviceName: string;
  category: LocalHelpCategoryId;
  plz: string;
  careGrade: number;
  kassenShortName: string;
  selectedQuestions: string[];
}): { subject: string; body: string } {
  const categoryMeta = LOCAL_HELP_CATEGORIES[params.category] || LOCAL_HELP_CATEGORIES.alltagshilfe;
  const gradeText =
    params.careGrade >= 1
      ? `Pflegegrad ${params.careGrade}`
      : 'aktuell in Vorbereitung / Beantragung eines Pflegegrads';

  const questionsToUse =
    params.selectedQuestions.length > 0
      ? params.selectedQuestions
      : categoryMeta.checklistQuestions;

  const bulletList = questionsToUse.map((q) => `- ${q}`).join('\n');

  const subject = `Anfrage: ${categoryMeta.title} im Bereich PLZ ${params.plz}`;
  const body = `Guten Tag liebes Team von ${params.serviceName},

wir suchen für unsere Familie im Bereich der Postleitzahl ${params.plz} Unterstützung im Bereich „${categoryMeta.title}“ (${gradeText}, Pflegekasse: ${params.kassenShortName}).

Dazu hätten wir vorab folgende kurze Fragen:
${bulletList}

Über eine kurze Rückmeldung zu Ihren freien Kapazitäten – gerne per E-Mail oder telefonisch – freuen wir uns sehr.

Mit freundlichen Grüßen`;

  return { subject, body };
}

export interface SaveContactedServiceParams {
  service: LocalServiceHit;
  checkedQuestions: string[];
  status: ContactedLocalServiceStatus;
  notes: string;
  dateFormatted?: string;
}

export function getContactStatusLabel(status: ContactedLocalServiceStatus): string {
  switch (status) {
    case 'kapazitaet_frei':
      return 'Kapazität frei / Erstgespräch vereinbart';
    case 'warteliste_rueckruf':
      return 'Rückruf offen / Warteliste';
    case 'keine_kapazitaet':
      return 'Aktuell keine Kapazität';
  }
}

/**
 * Speichert das Kontakt-Ergebnis aus Schritt 4 im aktiven Pflegefall (`activeCase.contactedServices`)
 * UND dokumentiert es automatisch in Fach 5 (Telefon- & E-Mail-Notizen: `documents` + `callLogs`).
 */
export function saveContactedServiceToCase(
  profile: CareProfile,
  params: SaveContactedServiceParams
): CareProfile {
  const todayStr = params.dateFormatted || new Date().toLocaleDateString('de-DE');
  const categoryMeta =
    LOCAL_HELP_CATEGORIES[params.service.category] || LOCAL_HELP_CATEGORIES.alltagshilfe;
  const statusLabel = getContactStatusLabel(params.status);
  const cleanNotes = params.notes.trim();
  const entryId = `contacted-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const contactedEntry: ContactedLocalServiceEntry = {
    id: entryId,
    serviceName: params.service.name,
    category: params.service.category,
    categoryLabel: categoryMeta.title,
    budgetLabel: categoryMeta.budgetBadge,
    plz: params.service.plz,
    address: params.service.address,
    phone: params.service.phone,
    mapsUrl: params.service.mapsUrl,
    checkedQuestions: [...params.checkedQuestions],
    status: params.status,
    notes: cleanNotes,
    contactedAt: todayStr,
  };

  const summaryParts = [
    `Status: ${statusLabel}`,
    `Kategorie: ${categoryMeta.title} (${categoryMeta.budgetBadge})`,
    `Adresse: ${params.service.address}`,
    params.service.phone ? `Tel.: ${params.service.phone}` : 'Telefon über Google Maps geprüft',
    params.checkedQuestions.length > 0
      ? `Besprochene Punkte (${params.checkedQuestions.length}): ${params.checkedQuestions.join(' · ')}`
      : null,
    cleanNotes ? `Notiz: ${cleanNotes}` : null,
  ].filter(Boolean);

  const newDocItem: DocumentItem = {
    id: `doc-fach5-${entryId}`,
    folderId: 'fach_5_telefon_email_notizen',
    title: `Kontakt-Protokoll: ${params.service.name} (PLZ ${params.service.plz})`,
    status: 'vorhanden',
    updatedAt: todayStr,
    hint: summaryParts.join(' | '),
    requiredFor: ['alltag'],
    jargonTerm: categoryMeta.sgbReference,
    jargonExplanation: categoryMeta.budgetExplanation,
  };

  const newCallLogItem: CallLogItem = {
    id: `call-fach5-${entryId}`,
    date: todayStr,
    contactPartner: `${params.service.name} (${categoryMeta.shortTitle} · PLZ ${params.service.plz})`,
    channel: 'Telefonat',
    keyTakeaway: `${statusLabel}.${cleanNotes ? ` ${cleanNotes}` : ''} (${categoryMeta.budgetBadge})`,
    nextStepDeadline:
      params.status === 'kapazitaet_frei'
        ? 'Kostenvoranschlag / Ersttermin für Fach 4 bereitlegen'
        : params.status === 'warteliste_rueckruf'
          ? 'Rückruf abwarten oder weiteren Dienst aus der PLZ-Suche kontaktieren'
          : 'Weiteren Anbieter aus der PLZ-Suche prüfen',
  };

  const existingServices = Array.isArray(profile.contactedServices)
    ? profile.contactedServices
    : [];

  return {
    ...profile,
    contactedServices: [contactedEntry, ...existingServices],
    documents: [newDocItem, ...(profile.documents || [])],
    callLogs: [newCallLogItem, ...(profile.callLogs || [])],
  };
}
