/**
 * REGULATORISCH ISOLIERTER DiGA-THERAPIE-KERN (MDR / BfArM-Logik)
 * ----------------------------------------------------------------------------
 * 100 % deterministischer, leitlinienbasierter 12-Wochen-KVT-Pfad speziell für
 * pflegende Angehörige. Lebt ausschließlich auf Account-Ebene (AccountState.caregiverTherapy)
 * und ist durch eine strikte KI-Firewall technisch vollständig von CareCase[]
 * sowie allen generativen KI-Funktionen (Gemini-Chat & Smart-Capture) getrennt.
 */

export type CaregiverProgramStatus = 'not_started' | 'active' | 'completed';

export type CaregiverSafetyGateStatus = 'pending' | 'cleared' | 'crisis_blocked';

export interface CaregiverCheckInEntry {
  date: string; // Format TT.MM.JJJJ oder YYYY-MM-DD
  phq9Score: number; // 0 bis 27 (validierte Depressions-/Belastungsskala PHQ-9)
  stressScore: number; // 0 bis 10 (validierte Pflege-Stress-Skala)
}

export interface CaregiverEmergencyPlan {
  warningSigns: string;
  safePerson: string;
}

export interface CaregiverTherapyState {
  programStatus: CaregiverProgramStatus;
  activationCode: string; // Platzhalter für späteren Kassen-Freischaltcode (z. B. BARMER DiGA-Code)
  currentWeek: number; // 1 bis 12
  completedLessonIds: string[];
  checkIns: CaregiverCheckInEntry[];
  personalEmergencyPlan: CaregiverEmergencyPlan;
  safetyGateStatus?: CaregiverSafetyGateStatus;
  lessonJournalEntries?: Record<string, string>;
}

export type KvtUnitCategory = 'psychoeducation' | 'cognitive_exercise' | 'reflection_check';

export interface KvtStepOption {
  id: string;
  label: string;
  description: string;
  therapeuticFeedback: string;
}

export interface KvtLessonStep {
  stepNumber: number;
  stepType: KvtUnitCategory;
  stepBadgeLabel: string;
  title: string;
  leadText: string;
  bodyParagraphs: string[];
  keyTakeaway: string;
  interactivePromptQuestion: string;
  options: KvtStepOption[];
  writingPromptLabel?: string;
  writingPromptPlaceholder?: string;
  everydayTransferTask?: string;
}

export interface KvtLessonUnit {
  id: string;
  weekNumber: number;
  unitNumber: number;
  category: KvtUnitCategory;
  categoryLabel: string;
  durationMinutes: number;
  title: string;
  subtitle: string;
  clinicalGoal: string;
  steps: KvtLessonStep[];
}

export interface KvtWeekModule {
  weekNumber: number; // 1 bis 12
  title: string;
  subtitle: string;
  clinicalFocus: string;
  summary: string;
  lessons: KvtLessonUnit[];
}

/**
 * Hilfsfunktion zum deterministischen Aufbau der 3 KVT-Schritte pro 5-Minuten-Einheit
 * im ruhigen Duolingo-Schritt-für-Schritt-Stil (ohne KI-Generierung).
 */
function buildDeterministicLessonSteps(params: {
  psychoTitle: string;
  psychoLead: string;
  psychoParagraphs: string[];
  psychoTakeaway: string;
  psychoQuestion: string;
  psychoOptions: [KvtStepOption, KvtStepOption, KvtStepOption];
  exerciseTitle: string;
  exerciseLead: string;
  exerciseParagraphs: string[];
  exerciseTakeaway: string;
  exerciseQuestion: string;
  exerciseOptions: [KvtStepOption, KvtStepOption, KvtStepOption];
  reflectionTitle: string;
  reflectionLead: string;
  reflectionParagraphs: string[];
  reflectionTakeaway: string;
  reflectionQuestion: string;
  reflectionOptions: [KvtStepOption, KvtStepOption, KvtStepOption];
  writingPromptLabel?: string;
  writingPromptPlaceholder?: string;
  everydayTransferTask?: string;
}): KvtLessonStep[] {
  return [
    {
      stepNumber: 1,
      stepType: 'psychoeducation',
      stepBadgeLabel: 'Schritt 1 von 3 · Psychoedukation',
      title: params.psychoTitle,
      leadText: params.psychoLead,
      bodyParagraphs: params.psychoParagraphs,
      keyTakeaway: params.psychoTakeaway,
      interactivePromptQuestion: params.psychoQuestion,
      options: params.psychoOptions,
    },
    {
      stepNumber: 2,
      stepType: 'cognitive_exercise',
      stepBadgeLabel: 'Schritt 2 von 3 · Reflexions- & Schreibübung',
      title: params.exerciseTitle,
      leadText: params.exerciseLead,
      bodyParagraphs: params.exerciseParagraphs,
      keyTakeaway: params.exerciseTakeaway,
      interactivePromptQuestion: params.exerciseQuestion,
      options: params.exerciseOptions,
      writingPromptLabel:
        params.writingPromptLabel ||
        'Persönliche Reflexions- & Schreibübung (Gedanken-Check / Kraft-Bilanz – lokal gespeichert):',
      writingPromptPlaceholder:
        params.writingPromptPlaceholder ||
        'Notiere hier optional deinen eigenen Gedanken-Check, deinen entlastenden Satz oder deine heutige Erkenntnis…',
    },
    {
      stepNumber: 3,
      stepType: 'reflection_check',
      stepBadgeLabel: 'Schritt 3 von 3 · Konkreter Alltags-Transfer',
      title: params.reflectionTitle,
      leadText: params.reflectionLead,
      bodyParagraphs: params.reflectionParagraphs,
      keyTakeaway: params.reflectionTakeaway,
      interactivePromptQuestion: params.reflectionQuestion,
      options: params.reflectionOptions,
      everydayTransferTask:
        params.everydayTransferTask ||
        `${params.reflectionTitle}: ${params.reflectionTakeaway}`,
    },
  ];
}

/**
 * STATISCHER, DETERMINISTISCHER 12-WOCHEN-KVT-LEHRPLAN FÜR PFLEGENDE ANGEHÖRIGE
 * Keine generative KI, 100 % reproduzierbar und prüfbar nach DiGA-/BfArM-Anforderungen.
 */
export const CAREGIVER_KVT_CURRICULUM: readonly KvtWeekModule[] = [
  {
    weekNumber: 1,
    title: 'Akute Überlastung stoppen & Nervensystem beruhigen',
    subtitle: 'Warum Dauerbereitschaft erschöpft und wie du in 90 Sekunden aus dem Alarmmodus aussteigst.',
    clinicalFocus: 'Autonome Stressregulation & physiologische Entkopplung bei Pflege-Dauerbereitschaft',
    summary:
      'Pflegende Angehörige befinden sich oft über Monate in einer stillen Alarmbereitschaft. In Woche 1 lernst du, körperliche Überlastungssignale früh zu erkennen und dein vegetatives Nervensystem gezielt herunterzuregulieren.',
    lessons: [
      {
        id: 'w1_u1_alarmmodus',
        weekNumber: 1,
        unitNumber: 1,
        category: 'psychoeducation',
        categoryLabel: 'Psychoedukation · 5 Min.',
        durationMinutes: 5,
        title: 'Der unsichtbare Pflege-Alarmmodus im Körper',
        subtitle: 'Verstehen, warum dein Körper auch in ruhigen Momenten unter Hochspannung steht.',
        clinicalGoal: 'Erkennen der chronischen Sympathikus-Aktivierung bei häuslicher Pflegeverantwortung.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Warum „Einfach mal entspannen“ in der Pflege nicht funktioniert',
          psychoLead:
            'Wenn du ständig auf ein Rufen, einen Sturz oder das Telefon achtest, bleibt dein autonomes Nervensystem im Wachsamkeits-Modus (Hypervigilanz).',
          psychoParagraphs: [
            'In der Kognitiven Verhaltenstherapie (KVT) unterscheiden wir zwischen akuter Belastung und chronischer Alarmbereitschaft. Selbst wenn du auf dem Sofa sitzt, scannt dein Gehirn im Hintergrund mögliche Gefahren für deinen Angehörigen.',
            'Diese Dauerwachsamkeit ist keine persönliche Schwäche, sondern eine biologische Schutzreaktion. Sie führt jedoch dazu, dass Stresshormone wie Cortisol kaum noch vollständig abgebaut werden.',
          ],
          psychoTakeaway:
            'Erschöpfung entsteht nicht nur durch körperliches Heben, sondern vor allem durch ununterbrochene mentale Rufbereitschaft.',
          psychoQuestion: 'Welches Anzeichen der Dauerbereitschaft bemerkst du bei dir aktuell am häufigsten?',
          psychoOptions: [
            {
              id: 'w1_u1_s1_opt1',
              label: 'Innere Unruhe, selbst wenn gerade alles erledigt ist',
              description: 'Das Gefühl, jederzeit aufspringen oder reagieren zu müssen.',
              therapeuticFeedback:
                'Ein klassisches Zeichen von Hypervigilanz. Dein Nervensystem hat verlernt, zwischen aktivem Dienst und sicherer Pause zu unterscheiden.',
            },
            {
              id: 'w1_u1_s1_opt2',
              label: 'Flacher Atem, Druck im Brustkorb oder verspannte Schultern',
              description: 'Körperliche Anspannung als ständiger Begleiter durch den Tag.',
              therapeuticFeedback:
                'Dein Körper hält Muskelspannung bereit, um sofort helfen zu können. Gezieltes langes Ausatmen löst diesen Reflex.',
            },
            {
              id: 'w1_u1_s1_opt3',
              label: 'Reizbarkeit bei kleinen zusätzlichen Fragen oder Störungen',
              description: 'Das sprichwörtliche Fass läuft schon bei Kleinigkeiten über.',
              therapeuticFeedback:
                'Reizbarkeit ist fast immer ein Symptom von Überlastung – kein Charakterfehler. Dein Arbeitsspeicher ist schlicht voll.',
            },
          ],
          exerciseTitle: 'Kognitive Entkopplung: „Jetzt gerade ist Sicherheit“',
          exerciseLead:
            'Unser Gehirn reagiert auf vorgestellte Gefahren genauso stark wie auf echte Notfälle. Wir unterbrechen diese Schleife mit einem Realitäts-Check.',
          exerciseParagraphs: [
            'Halte für einen kurzen Moment inne und prüfe nüchtern die Gegenwart: Liegt in exakt diesen 60 Sekunden ein akuter medizinischer Notfall vor – oder ist es nur die gewohnte Anspannung?',
            'Formuliere innerlich den entlastenden KVT-Ankersatz: „In diesen fünf Minuten ist für alles Wichtige gesorgt. Ich darf meine Schultern jetzt sinken lassen.“',
          ],
          exerciseTakeaway:
            'Ein bewusster Gegenwarts-Check signalisiert dem Angstzentrum (Amygdala), dass der Alarm für diesen Moment beendet werden darf.',
          exerciseQuestion: 'Welcher KVT-Ankersatz hilft dir heute am meisten, den inneren Alarm leiser zu stellen?',
          exerciseOptions: [
            {
              id: 'w1_u1_s2_opt1',
              label: '„In dieser Minute ist alles sicher – ich muss jetzt nichts lösen.“',
              description: 'Trennt akute Notfälle von bloßem Voraus-Grübeln.',
              therapeuticFeedback:
                'Sehr wirksam bei ständiger Sorge vor Stürzen oder Verschlechterungen.',
            },
            {
              id: 'w1_u1_s2_opt2',
              label: '„Ich bin heute gut genug – nicht perfekt, aber verlässlich da.“',
              description: 'Nimmt den überhöhten Perfektionsdruck aus dem Pflegealltag.',
              therapeuticFeedback:
                'Perfektionismus in der Pflege führt direkt in die Erschöpfung. „Gut genug“ schützt beide Seiten.',
            },
            {
              id: 'w1_u1_s2_opt3',
              label: '„Mein Körper darf für drei tiefe Atemzüge Pause machen.“',
              description: 'Körperorientierter Einstieg ohne große gedankliche Hürde.',
              therapeuticFeedback:
                'Drei ruhige Atemzüge mit verlängerter Ausatmung aktivieren nachweislich den Ruhenerv (Parasympathikus).',
            },
          ],
          reflectionTitle: 'Dein 90-Sekunden-Reset für heute',
          reflectionLead:
            'Verankere eine winzige, realistische Unterbrechung in deinem heutigen Tagesablauf.',
          reflectionParagraphs: [
            'Wähle einen festen Alltags-Auslöser (z. B. nach dem Händewaschen oder beim Warten auf den Wasserkocher), an dem du heute dreimal langsam doppelt so lang ausatmest wie einatmest.',
          ],
          reflectionTakeaway:
            'Kleine, an feste Routinen gekoppelte Mikro-Pausen wirken nachhaltiger als seltene lange Auszeiten.',
          reflectionQuestion: 'An welchen täglichen Moment koppelst du heute deinen 90-Sekunden-Reset?',
          reflectionOptions: [
            {
              id: 'w1_u1_s3_opt1',
              label: 'Direkt nach dem Händewaschen im Bad',
              description: 'Ein Moment, der mehrmals täglich ohnehin stattfindet.',
              therapeuticFeedback: 'Ausgezeichnete Wahl – das warme Wasser unterstützt sofort die körperliche Entspannung.',
            },
            {
              id: 'w1_u1_s3_opt2',
              label: 'Beim ersten Kaffee oder Tee am Vor- oder Nachmittag',
              description: 'Die ersten drei Schlucke im Sitzen ohne Smartphone oder Papierkram.',
              therapeuticFeedback: 'Ein starker Anker: Verbinde die Wärme der Tasse mit drei ruhigen Ausatemzügen.',
            },
            {
              id: 'w1_u1_s3_opt3',
              label: 'Vor dem Öffnen der Wohnungstür bzw. beim Zimmerwechsel',
              description: 'Kurzes Innehalten an der Türklinke.',
              therapeuticFeedback: 'Die „Türklinken-Pause“ hilft hervorragend, Stress nicht von einem Raum in den nächsten mitzunehmen.',
            },
          ],
        }),
      },
      {
        id: 'w1_u2_atem_anker',
        weekNumber: 1,
        unitNumber: 2,
        category: 'cognitive_exercise',
        categoryLabel: 'Kognitive Übung · 5 Min.',
        durationMinutes: 5,
        title: 'Die 4-6-Atembremse & Gedanken-Stopp bei Überforderung',
        subtitle: 'Konkrete Akut-Technik, wenn mehrere Anforderungen gleichzeitig auf dich einprasseln.',
        clinicalGoal: 'Erlernen der 4-6-Atmung und kognitiven Priorisierung in Akutsituationen.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Was passiert im Gehirn bei Reizüberflutung?',
          psychoLead:
            'Wenn Pflege, Haushalt, Anträge und eigene Sorgen gleichzeitig rufen, blockiert der präfrontale Kortex.',
          psychoParagraphs: [
            'Unter akutem Stress verengt sich unsere Aufmerksamkeit auf einen Tunnelblick. Gleichzeitig steigt der Puls, und einfache Entscheidungen fallen plötzlich schwer.',
            'Über die verlängerte Ausatmung (4 Sekunden ein, 6 Sekunden aus) senden Dehnungsrezeptoren der Lunge ein direktes Entwarnungssignal an das Stammhirn.',
          ],
          psychoTakeaway: 'Du kannst dein Denken erst ordnen, wenn dein Atem den körperlichen Stresspegel gesenkt hat.',
          psychoQuestion: 'In welcher Situation gerätst du aktuell am schnellsten in inneren Zeitdruck?',
          psychoOptions: [
            {
              id: 'w1_u2_s1_opt1',
              label: 'Morgens, wenn Pflege, Medikamente und Termine zusammenkommen',
              description: 'Starker Start-Stress direkt nach dem Aufstehen.',
              therapeuticFeedback: 'Morgen-Spitzen lassen sich entschärfen, indem nur der allererste Schritt fokussiert wird.',
            },
            {
              id: 'w1_u2_s1_opt2',
              label: 'Bei unerwarteten Zwischenfällen oder Telefonaten mit Behörden/Kassen',
              description: 'Plötzliche Unterbrechungen werfen den Tagesplan um.',
              therapeuticFeedback: 'Gerade nach Telefonaten braucht das Nervensystem 60 Sekunden, um das Adrenalin abzubauen.',
            },
            {
              id: 'w1_u2_s1_opt3',
              label: 'Spätnachmittags, wenn die eigene Kraft nachlässt',
              description: 'Erschöpfung trifft auf noch offene Aufgaben.',
              therapeuticFeedback: 'Am Nachmittag sinkt die kognitive Reserve – hier hilft bewusstes Streichen unwichtiger Aufgaben.',
            },
          ],
          exerciseTitle: 'Übung: Das 1-Sachen-Prinzip anwenden',
          exerciseLead:
            'Atme jetzt einmal 4 Sekunden ruhig durch die Nase ein – und 6 Sekunden langsam aus. Danach ordnen wir die Gedanken.',
          exerciseParagraphs: [
            'Statt fünf offene Baustellen gleichzeitig im Kopf zu wälzen, teilen wir Aufgaben kognitiv in zwei Körbe: „Muss in den nächsten 30 Minuten passieren“ und „Darf warten“.',
            'Alles, was keine unmittelbare Gefahr für Gesundheit oder Sicherheit darstellt, darf heute ohne schlechtes Gewissen in den zweiten Korb wandern.',
          ],
          exerciseTakeaway: 'Gleichzeitigkeit im Kopf erzeugt Panik – Nacheinander erzeugt Handlungsfähigkeit.',
          exerciseQuestion: 'Welche Aufgabe darfst du heute bewusst auf „Später oder Morgen“ verschieben?',
          exerciseOptions: [
            {
              id: 'w1_u2_s2_opt1',
              label: 'Nicht dringende Haushaltsarbeiten (Aufräumen, Putzen, Wäsche)',
              description: 'Der Haushalt muss in Pflegephasen keinen Schönheitspreis gewinnen.',
              therapeuticFeedback: 'Richtig: Ein ausgeruhter Angehöriger ist unendlich wertvoller als eine perfekt aufgeräumte Küche.',
            },
            {
              id: 'w1_u2_s2_opt2',
              label: 'Bürokratie oder E-Mails ohne heutige Frist',
              description: 'Papierkram auf ein festes 20-Minuten-Fenster begrenzen.',
              therapeuticFeedback: 'Bürokratie außerhalb fester Zeiten frisst Erholungsenergie. Gut abgegrenzt!',
            },
            {
              id: 'w1_u2_s2_opt3',
              label: 'Erwartungen Dritter oder nicht dringende Rückrufe',
              description: 'Du musst nicht für jeden sofort erreichbar sein.',
              therapeuticFeedback: 'Gesunde Erreichbarkeitsgrenzen schützen deine Kernkraft.',
            },
          ],
          reflectionTitle: 'Reflexions-Check: Wirkung spüren',
          reflectionLead: 'Vergleiche kurz deine innere Anspannung vor 5 Minuten mit deinem jetzigen Zustand.',
          reflectionParagraphs: [
            'Schon eine Reduktion der inneren Anspannung um 10 bis 20 Prozent reicht aus, um wieder klar und ruhig handeln zu können.',
          ],
          reflectionTakeaway: 'Selbstfürsorge im Pflegealltag bedeutet nicht stundenlange Wellness, sondern verlässliche Selbstregulation.',
          reflectionQuestion: 'Wie fühlt sich dein Stresspegel nach dieser kurzen Strukturierung an?',
          reflectionOptions: [
            {
              id: 'w1_u2_s3_opt1',
              label: 'Spürbar ruhiger und sortierter im Kopf',
              description: 'Der nächste kleine Schritt ist klar.',
              therapeuticFeedback: 'Wunderbar. Nimm diese Ruhe mit in die nächste Stunde.',
            },
            {
              id: 'w1_u2_s3_opt2',
              label: 'Etwas entlastet, auch wenn die Aufgaben bleiben',
              description: 'Die Distanz zu den Anforderungen ist größer geworden.',
              therapeuticFeedback: 'Genau darum geht es in der KVT: Nicht jede Last verschwindet sofort, aber unser Umgang damit wird leichter.',
            },
            {
              id: 'w1_u2_s3_opt3',
              label: 'Noch stark erschöpft – ich brauche heute besonders viel Nachsicht mit mir',
              description: 'Ehrliche Wahrnehmung einer hohen Grundbelastung.',
              therapeuticFeedback: 'Danke für deine Ehrlichkeit zu dir selbst. Fahre heute auf Sparflamme und nutze bei Bedarf den Belastungs-Check.',
            },
          ],
        }),
      },
      {
        id: 'w1_u3_energiekonto',
        weekNumber: 1,
        unitNumber: 3,
        category: 'reflection_check',
        categoryLabel: 'Reflexions-Check · 5 Min.',
        durationMinutes: 5,
        title: 'Wochen-Bilanz: Dein persönliches Energiekonto',
        subtitle: 'Energieräuber und Kraftspender im Pflegealltag realistisch bilanzieren.',
        clinicalGoal: 'Verhaltensaktivierung und Schutz vor schleichender Erschöpfungsdepression.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Das Prinzip des Energiekontos in der Pflege',
          psychoLead: 'Niemand kann dauerhaft mehr Energie abbuchen, als ab und zu wieder eingezahlt wird.',
          psychoParagraphs: [
            'Pflegende Angehörige betrachten eigene Erholung oft als Luxus, der erst erlaubt ist, wenn dem Pflegebedürftigen „gar nichts mehr fehlt“. Da chronische Pflege aber ein Marathon ist, tritt dieser Moment selten von allein ein.',
          ],
          psychoTakeaway: 'Eigene Stabilität ist die wichtigste Voraussetzung für jede häusliche Pflege.',
          psychoQuestion: 'Wie würdest du den aktuellen Kontostand deiner persönlichen Kraftreserven beschreiben?',
          psychoOptions: [
            {
              id: 'w1_u3_s1_opt1',
              label: 'Stabil, aber mit deutlichen Schwankungen im Wochenverlauf',
              description: 'Gute Tage wechseln sich mit anstrengenden Tagen ab.',
              therapeuticFeedback: 'Ein guter Zeitpunkt, um feste Erholungsinseln vor einer Überlastung einzubauen.',
            },
            {
              id: 'w1_u3_s1_opt2',
              label: 'Im Dispo – ich funktioniere vor allem aus Pflichtgefühl',
              description: 'Eigene Bedürfnisse stehen fast komplett hinten an.',
              therapeuticFeedback: 'Wichtiger Warnhinweis: Wenn wir nur noch funktionieren, braucht das System dringend kleine Entlastungen.',
            },
            {
              id: 'w1_u3_s1_opt3',
              label: 'Akut erschöpft – jede Kleinigkeit kostet große Überwindung',
              description: 'Tiefe körperliche und emotionale Müdigkeit.',
              therapeuticFeedback: 'Bitte nimm dieses Signal ernst und prüfe auch formelle Entlastungsleistungen (z. B. Entlastungsbetrag oder Verhinderungspflege).',
            },
          ],
          exerciseTitle: 'Eine 10-Minuten-Einzahlung festlegen',
          exerciseLead: 'Welche realistische Kleinigkeit tut nur dir allein gut – ohne organisatorischen Aufwand?',
          exerciseParagraphs: [
            'In der Verhaltenstherapie nutzen wir „Mikro-Aktivierungen“: 10 Minuten an der frischen Luft, Musik hören, ein kurzes Gespräch mit einem wohlwollenden Menschen oder bewusstes Nichtstun.',
          ],
          exerciseTakeaway: 'Schon 10 geschützte Minuten pro Tag durchbrechen das Gefühl des Ausgeliefertseins.',
          exerciseQuestion: 'Welche 10-Minuten-Einzahlung gönnst du deinem Energiekonto in den nächsten 24 Stunden?',
          exerciseOptions: [
            {
              id: 'w1_u3_s2_opt1',
              label: '10 Minuten frische Luft oder Blick ins Grüne ohne Telefon',
              description: 'Kurzer Tapetenwechsel für Augen und Nervensystem.',
              therapeuticFeedback: 'Tageslicht und Weitblick senken nachweislich die muskuläre und mentale Anspannung.',
            },
            {
              id: 'w1_u3_s2_opt2',
              label: 'Eine warme Dusche oder Tasse Tee in völliger Ruhe',
              description: 'Bewusste sensorische Erholung.',
              therapeuticFeedback: 'Wärme entspannt das vegetative Nervensystem unmittelbar.',
            },
            {
              id: 'w1_u3_s2_opt3',
              label: 'Ein ehrliches, entlastendes Gespräch mit einer vertrauten Person',
              description: 'Nicht über Pflege-To-dos, sondern über dich.',
              therapeuticFeedback: 'Soziale Resonanz schützt vor dem Gefühl, mit allem allein zu sein.',
            },
          ],
          reflectionTitle: 'Abschluss von Woche 1',
          reflectionLead: 'Du hast den ersten Baustein für deine eigene psychische Widerstandskraft gelegt.',
          reflectionParagraphs: [
            'Merke dir für die kommenden Tage: Jedes Mal, wenn du deinen Atem verlangsamst und deine Grenzen achtest, schützt du deine Gesundheit als Pflegeperson.',
          ],
          reflectionTakeaway: 'Du bist in diesem Versorgungssystem genauso wichtig wie die Person, die du pflegst.',
          reflectionQuestion: 'Welchen Kerngedanken nimmst du aus Woche 1 mit?',
          reflectionOptions: [
            {
              id: 'w1_u3_s3_opt1',
              label: 'Meine Pausen sind kein Egoismus, sondern notwendiger Gesundheitsschutz.',
              description: 'Neubewertung von Erholung.',
              therapeuticFeedback: 'Ein zentraler kognitiver Meilenstein für pflegende Angehörige.',
            },
            {
              id: 'w1_u3_s3_opt2',
              label: 'Ich erkenne meinen inneren Alarmmodus früher und atme bewusst aus.',
              description: 'Körperliche Frühwarnzeichen nutzen.',
              therapeuticFeedback: 'Frühes Gegensteuern verhindert das Hochschaukeln von Stress.',
            },
            {
              id: 'w1_u3_s3_opt3',
              label: 'Ich erledige Aufgaben nacheinander statt gleichzeitig im Kopf.',
              description: 'Kognitive Entlastung durch das 1-Sachen-Prinzip.',
              therapeuticFeedback: 'Das schützt dein Arbeitsgedächtnis jeden Tag.',
            },
          ],
        }),
      },
    ],
  },
  {
    weekNumber: 2,
    title: 'Schuldgefühle gegenüber Eltern/Partner einordnen',
    subtitle: 'Den inneren Kritiker („Ich tue nie genug“) erkennen und durch faire, realistische Maßstäbe ersetzen.',
    clinicalFocus: 'Kognitive Umstrukturierung dysfunktionaler Schuld- und Pflichtüberzeugungen',
    summary:
      'Kaum ein Gefühl belastet pflegende Angehörige so stark wie chronische Schuldgefühle. In Woche 2 analysieren wir automatische Schuldgedanken und ersetzen überhöhte Selbstvorwürfe durch realistische, wohlwollende Bewertungen.',
    lessons: [
      {
        id: 'w2_u1_schuld_falle',
        weekNumber: 2,
        unitNumber: 1,
        category: 'psychoeducation',
        categoryLabel: 'Psychoedukation · 5 Min.',
        durationMinutes: 5,
        title: 'Echte Schuld vs. übernommenes Pflege-Schuldgefühl',
        subtitle: 'Warum du dich oft schuldig fühlst, obwohl du täglich dein Bestes gibst.',
        clinicalGoal: 'Unterscheidung zwischen realem Fehlverhalten und überhöhtem Verantwortungsgefühl.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Warum Schuldgefühle in der Pflege fast jeden treffen',
          psychoLead: 'Ein Schuldgefühl beweist noch lange nicht, dass du tatsächlich etwas falsch gemacht hast.',
          psychoParagraphs: [
            'In der KVT sprechen wir vom „emotionalen Beweis“: Weil wir uns schlecht fühlen, wenn der gepflegte Mensch traurig, schmerzgeplagt oder unzufrieden ist, glauben wir automatisch, wir seien daran schuld.',
            'Doch Krankheit, Alterungsprozesse und Pflegebedürftigkeit lassen sich durch noch so viel Aufopferung nicht ungeschehen machen.',
          ],
          psychoTakeaway: 'Du bist verantwortlich für deine realistische Unterstützung – nicht für den Verlauf der Erkrankung.',
          psychoQuestion: 'Welcher typische Schuldgedanke taucht bei dir am ehesten auf?',
          psychoOptions: [
            {
              id: 'w2_u1_s1_opt1',
              label: '„Ich bin zu ungeduldig oder sollte noch mehr Zeit haben.“',
              description: 'Selbstvorwurf nach anstrengenden Gesprächen oder Situationen.',
              therapeuticFeedback: 'Ungeduld nach stundenlanger Belastung ist ein menschliches Ermüdungssignal.',
            },
            {
              id: 'w2_u1_s1_opt2',
              label: '„Wenn ich mir freie Zeit nehme, lasse ich meinen Angehörigen im Stich.“',
              description: 'Schuldgefühl bei eigenen Terminen oder Ruhepausen.',
              therapeuticFeedback: 'Abwesenheit für einige Stunden ist kein Im-Stich-Lassen, sondern sichert deine Kraft für morgen.',
            },
            {
              id: 'w2_u1_s1_opt3',
              label: '„Ich kann es trotz aller Mühe nicht so gut machen wie früher.“',
              description: 'Trauer und Hilflosigkeit gegenüber dem Krankheitsverlauf.',
              therapeuticFeedback: 'Hier tarnt sich Ohnmacht gegenüber der Krankheit als unberechtigtes Schuldgefühl.',
            },
          ],
          exerciseTitle: 'Der Freundinnen-/Freundes-Perspektivwechsel',
          exerciseLead: 'Wir sind zu uns selbst oft zehnmal härter als zu jedem anderen Menschen.',
          exerciseParagraphs: [
            'Stell dir vor, ein guter Freund würde exakt deine aktuelle Pflege-, Berufs- und Lebenslast tragen und dir sagen: „Ich mache einfach viel zu wenig.“',
            'Würdest du ihm zustimmen – oder würdest du ihm voller Respekt aufzeigen, was er jeden Tag leistet?',
          ],
          exerciseTakeaway: 'Wende denselben fairen Maßstab, den du für andere hast, auch auf dich selbst an.',
          exerciseQuestion: 'Was würdest du einem guten Freund in deiner Situation ehrlich sagen?',
          exerciseOptions: [
            {
              id: 'w2_u1_s2_opt1',
              label: '„Du trägst enorm viel – kein Mensch könnte das rund um die Uhr perfekt leisten.“',
              description: 'Anerkennung der realen Belastungsgrenze.',
              therapeuticFeedback: 'Nimm diesen Satz heute bewusst als gültigen Maßstab für dich selbst an.',
            },
            {
              id: 'w2_u1_s2_opt2',
              label: '„Du darfst auch mal müde oder genervt sein, ohne ein schlechter Mensch zu sein.“',
              description: 'Erlaubnis für normale menschliche Gefühle.',
              therapeuticFeedback: 'Gefühle von Erschöpfung schmälern deine Fürsorge und Verbundenheit in keiner Weise.',
            },
            {
              id: 'w2_u1_s2_opt3',
              label: '„Hilfe dazuzuholen ist klug und verantwortungsvoll, kein Versagen.“',
              description: 'Entlastung durch externe Unterstützung legitimieren.',
              therapeuticFeedback: 'Professionelle Hilfe einzubinden ist ein Zeichen guter Pflegeorganisation.',
            },
          ],
          reflectionTitle: 'Neuer Leitsatz gegen den inneren Kritiker',
          reflectionLead: 'Formuliere eine realistische Erlaubnis für diese Woche.',
          reflectionParagraphs: [
            'Schuldgefühle werden leiser, wenn wir sie als altes Pflicht-Echo erkennen, ihnen aber nicht mehr blind gehorchen.',
          ],
          reflectionTakeaway: 'Fürsorge braucht Selbstmitgefühl statt Selbstverurteilung.',
          reflectionQuestion: 'Welchen entlastenden Gedanken wählst du für Woche 2?',
          reflectionOptions: [
            {
              id: 'w2_u1_s3_opt1',
              label: '„Ich gebe mein realistisches Bestes – und das reicht.“',
              description: 'Klarer Stopp für endlose Selbstzweifel.',
              therapeuticFeedback: 'Ein starker, geerdeter Gedanke für jeden Tag.',
            },
            {
              id: 'w2_u1_s3_opt2',
              label: '„Ich bin für die Unterstützung da, aber ich kann die Krankheit nicht heilen.“',
              description: 'Trennung von Fürsorge und Allmachtsanspruch.',
              therapeuticFeedback: 'Diese Unterscheidung nimmt sofort Zentnerlast von den Schultern.',
            },
            {
              id: 'w2_u1_s3_opt3',
              label: '„Ein schlechtes Gewissen ist oft nur ein Zeichen, dass ich gerade eine Grenze schütze.“',
              description: 'Schuldgefühl als Wachstums-Signal umdeuten.',
              therapeuticFeedback: 'Genau: Wer zum ersten Mal gesunde Grenzen setzt, spürt anfangs oft ungewohntes Unbehagen.',
            },
          ],
        }),
      },
      {
        id: 'w2_u2_gedanken_check',
        weekNumber: 2,
        unitNumber: 2,
        category: 'cognitive_exercise',
        categoryLabel: 'Kognitive Übung · 5 Min.',
        durationMinutes: 5,
        title: 'Kognitive Umstrukturierung: Das „Muss-Diktat“ entschärfen',
        subtitle: 'Starre „Ich muss immer…“-Sätze in realistische, gesunde Handlungsoptionen verwandeln.',
        clinicalGoal: 'Abbau kognitiver Verzerrungen (Alles-oder-Nichts-Denken, Katastrophisieren).',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Die Tyrannei der „Immer“- und „Muss“-Sätze',
          psychoLead: 'Wörter wie „immer“, „sofort“ und „allein“ erzeugen im Gehirn permanenten Zwang.',
          psychoParagraphs: [
            'Albert Ellis und Aaron T. Beck zeigten in der KVT, dass absolute Forderungen an uns selbst („Ich muss immer freundlich und belastbar sein“) zwangsläufig zu Schuld und Erschöpfung führen.',
          ],
          psychoTakeaway: 'Wenn wir „Ich muss alles allein schaffen“ durch „Ich prüfe, was heute realistisch machbar ist“ ersetzen, sinkt der innere Druck sofort.',
          psychoQuestion: 'Welcher starre Satz setzt dich im Alltag am stärksten unter Druck?',
          psychoOptions: [
            {
              id: 'w2_u2_s1_opt1',
              label: '„Ich muss jederzeit sofort springen, wenn mein Angehöriger ruft.“',
              description: 'Ständige Sofort-Reaktion ohne Sekunde Verzögerung.',
              therapeuticFeedback: 'Sofern kein akuter Notfall vorliegt, sind 2 Minuten Ruhe vor dem Reagieren völlig legitim.',
            },
            {
              id: 'w2_u2_s1_opt2',
              label: '„Ich darf keine fremde Hilfe ins Haus holen, das wünscht mein Angehöriger nicht.“',
              description: 'Verzicht auf Entlastung aus Angst vor Ablehnung.',
              therapeuticFeedback: 'Langfristig ist der Erhalt deiner Gesundheit die einzige Chance, dass häusliche Pflege überhaupt weitergehen kann.',
            },
            {
              id: 'w2_u2_s1_opt3',
              label: '„Ich darf niemals zeigen, wie erschöpft oder traurig ich bin.“',
              description: 'Emotionale Fassade rund um die Uhr.',
              therapeuticFeedback: 'Gefühle zu unterdrücken kostet zusätzliche Kraft. Ehrlichkeit im geschützten Rahmen entlastet.',
            },
          ],
          exerciseTitle: 'Vom „Muss“ zur realistischen Alternative',
          exerciseLead: 'Wähle die gesunde kognitive Neuformulierung (Reframing) für deinen Alltag.',
          exerciseParagraphs: [
            'Gutes Reframing beschönigt nichts, sondern stellt die Realität fair und machbar dar.',
          ],
          exerciseTakeaway: 'Realistische Sprache schützt vor emotionaler Überforderung.',
          exerciseQuestion: 'Welche realistische Neuformulierung übernimmst du heute?',
          exerciseOptions: [
            {
              id: 'w2_u2_s2_opt1',
              label: '„Ich helfe zuverlässig – in einem Tempo, das auch meine Kraft erhält.“',
              description: 'Ersetzt den Zwang zur sofortigen Selbstaufgabe.',
              therapeuticFeedback: 'Ein gesunder Rhythmus hilft sowohl dir als auch der gepflegten Person.',
            },
            {
              id: 'w2_u2_s2_opt2',
              label: '„Externe Unterstützung im kleinen Rahmen sichert unser Zuhause-Bleiben langfristig.“',
              description: 'Verbindet Entlastung mit dem gemeinsamen Ziel.',
              therapeuticFeedback: 'Sehr kluge Brücke: Entlastung dient dem gemeinsamen Ziel, nicht der Abkehr.',
            },
            {
              id: 'w2_u2_s2_opt3',
              label: '„Auch wenn mein Angehöriger unzufrieden ist, darf ich stolz auf meine Hilfe sein.“',
              description: 'Macht deinen Selbstwert unabhängiger von Krankheitssymptomen.',
              therapeuticFeedback: 'Unzufriedenheit des Pflegebedürftigen entspringt oft dem Schmerz über den eigenen Kontrollverlust – nicht deiner Hilfe.',
            },
          ],
          reflectionTitle: 'Mini-Verankerung für diese Woche',
          reflectionLead: 'Beobachte in den nächsten Tagen wohlwollend, wann das Wort „muss“ in deinen Gedanken auftaucht.',
          reflectionParagraphs: [
            'Schon das stille Bemerken („Aha, da ist wieder mein innerer Antreiber“) schafft wohltuenden Abstand.',
          ],
          reflectionTakeaway: 'Du bist nicht deine strengen Gedanken – du kannst sie prüfen und korrigieren.',
          reflectionQuestion: 'Wie gehst du diese Woche mit einem aufkommenden Schuldgefühl um?',
          reflectionOptions: [
            {
              id: 'w2_u2_s3_opt1',
              label: 'Ich atme ruhig aus und prüfe, ob wirklich ein Fehler vorliegt oder nur Erschöpfung.',
              description: 'Kurzer Fakten-Check statt Selbstvorwurf.',
              therapeuticFeedback: 'Exakt das Kernwerkzeug der kognitiven Verhaltenstherapie.',
            },
            {
              id: 'w2_u2_s3_opt2',
              label: 'Ich rede innerlich so freundlich mit mir wie mit einem guten Freund.',
              description: 'Selbstmitgefühl aktivieren.',
              therapeuticFeedback: 'Selbstmitgefühl stärkt nachweislich die emotionale Resilienz.',
            },
            {
              id: 'w2_u2_s3_opt3',
              label: 'Ich gestehe mir eine kleine Pause zu, auch wenn das Gewissen kurz anklopft.',
              description: 'Verhaltensänderung trotz ungewohntem Gefühl.',
              therapeuticFeedback: 'Das Gehirn lernt durch neue Erfahrungen, dass die Welt bei einer Pause nicht untergeht.',
            },
          ],
        }),
      },
      {
        id: 'w2_u3_innere_antreiber',
        weekNumber: 2,
        unitNumber: 3,
        category: 'reflection_check',
        categoryLabel: 'Alltags-Transfer · 5 Min.',
        durationMinutes: 5,
        title: 'Innere Antreiber („Sei perfekt!“, „Mach es allen recht!“) entmachten',
        subtitle: 'Biografische Pflicht-Muster erkennen und durch gesunde Erlaubnissätze ersetzen.',
        clinicalGoal: 'Erkennen und Entschärfen überhöhter innerer Antreiber im Pflegekontext.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Wie innere Antreiber in der Pflege wirken',
          psychoLead: 'Viele Pflegende tragen seit der Kindheit Glaubenssätze wie „Erst die Arbeit, dann das Vergnügen“ oder „Sei stark und klage nicht“ in sich.',
          psychoParagraphs: [
            'Was im Berufsleben manchmal kurzfristig nützlich ist, wirkt in einer mehrjährigen Pflegesituation wie ein Brandbeschleuniger für Erschöpfung.',
            'Wenn dein innerer Antreiber verlangt, dass du es dem Pflegebedürftigen, der Familie und dem Arbeitgeber gleichzeitig zu 100 % recht machst, bleibst du selbst auf der Strecke.',
          ],
          psychoTakeaway: 'Du darfst alte Antreiber-Sätze prüfen und auf ein menschliches Maß herunterstufen.',
          psychoQuestion: 'Welcher innere Antreiber bestimmt dein Handeln in der Pflege am stärksten?',
          psychoOptions: [
            {
              id: 'w2_u3_s1_opt1',
              label: '„Mach es allen recht!“ – Ich halte Harmonie auf meine eigenen Kosten aufrecht.',
              description: 'Konfliktvermeidung und Überanpassung.',
              therapeuticFeedback: 'Harmonie, die nur durch deine Selbstaufgabe entsteht, ist keine echte Ruhe.',
            },
            {
              id: 'w2_u3_s1_opt2',
              label: '„Sei stark!“ – Ich zeige niemandem, wie schwer die Last geworden ist.',
              description: 'Hilfe erst annehmen, wenn gar nichts mehr geht.',
              therapeuticFeedback: 'Wahre Stärke zeigt sich darin, Belastungsgrenzen ehrlich auszusprechen.',
            },
            {
              id: 'w2_u3_s1_opt3',
              label: '„Sei perfekt!“ – Ich kontrolliere jedes Detail in Pflege und Haushalt.',
              description: 'Hoher Kontroll- und Qualitätsanspruch.',
              therapeuticFeedback: '80 Prozent Perfektion bei 100 Prozent erhaltener Gesundheit ist der klügere Weg.',
            },
          ],
          exerciseTitle: 'Schreib- & Reflexionsübung: Dein persönlicher Erlaubnissatz',
          exerciseLead: 'Setze deinem strengsten Antreiber eine schriftliche, wohlwollende Erlaubnis entgegen.',
          exerciseParagraphs: [
            'Formuliere deinen persönlichen Erlaubnissatz für diese Woche (z. B. „Ich darf Aufgaben abgeben, auch wenn andere sie anders erledigen als ich“).',
          ],
          exerciseTakeaway: 'Erlaubnissätze schaffen kognitiven Spielraum in Momenten hohen Pflichtdrucks.',
          exerciseQuestion: 'Welchen Erlaubnissatz verankerst du heute für dich?',
          exerciseOptions: [
            {
              id: 'w2_u3_s2_opt1',
              label: '„Ich darf meine eigenen Bedürfnisse genauso ernst nehmen wie die der anderen.“',
              description: 'Gegen den „Mach es allen recht“-Antreiber.',
              therapeuticFeedback: 'Stellt Gleichberechtigung im Versorgungssystem her.',
            },
            {
              id: 'w2_u3_s2_opt2',
              label: '„Ich darf offen sagen, wenn mir etwas zu viel wird, und Hilfe einfordern.“',
              description: 'Gegen den „Sei stark“-Antreiber.',
              therapeuticFeedback: 'Öffnet den Weg für familiäre und professionelle Unterstützung.',
            },
            {
              id: 'w2_u3_s2_opt3',
              label: '„Ich darf heute Fünfe gerade sein lassen – gut genug reicht völlig.“',
              description: 'Gegen den „Sei perfekt“-Antreiber.',
              therapeuticFeedback: 'Entlastet deinen Tag sofort um unnötige Zusatzarbeit.',
            },
          ],
          reflectionTitle: 'Alltags-Transfer: Antreiber-Stopp anwenden',
          reflectionLead: 'Wende deinen neuen Erlaubnissatz in den nächsten 24 Stunden bei einer konkreten Gelegenheit an.',
          reflectionParagraphs: [
            'Sobald du merkst, dass du aus reinem Pflichtgefühl eine zusätzliche Aufgabe übernehmen willst, halte inne und sprich deinen Erlaubnissatz innerlich aus.',
          ],
          reflectionTakeaway: 'Jede bewusste Unterbrechung eines alten Antreibers stärkt deine Selbstfürsorge.',
          reflectionQuestion: 'Wann setzt du deinen Erlaubnissatz das erste Mal konkret ein?',
          reflectionOptions: [
            {
              id: 'w2_u3_s3_opt1',
              label: 'Heute noch, wenn ich eine nicht dringende Zusatzaufgabe bewusst liegen lasse.',
              description: 'Direkte Entlastung im Tagesablauf.',
              therapeuticFeedback: 'Ein starker praktischer Abschluss für Woche 2.',
            },
            {
              id: 'w2_u3_s3_opt2',
              label: 'Beim nächsten Gespräch, in dem Erwartungen an mich herangetragen werden.',
              description: 'Soziale Umsetzung.',
              therapeuticFeedback: 'Schützt deine Grenzen direkt im Kontakt.',
            },
            {
              id: 'w2_u3_s3_opt3',
              label: 'Heute Abend, um den Tag ohne Selbstkritik abzuschließen.',
              description: 'Abendliche Entlastung.',
              therapeuticFeedback: 'Schenkt dir einen friedlichen Übergang in die Nacht.',
            },
          ],
        }),
      },
    ],
  },
  {
    weekNumber: 3,
    title: 'Gesunde Grenzen setzen trotz Pflegeverantwortung',
    subtitle: 'Liebevoll, aber klar „Nein“ oder „Später“ sagen, ohne die Beziehung zu gefährden.',
    clinicalFocus: 'Soziale Kompetenz, Abgrenzungstraining & Schutz der eigenen Belastungsgrenze',
    summary:
      'Wer niemals Grenzen setzt, brennt aus. In Woche 3 erarbeitest du ruhige, respektvolle Formulierungen, mit denen du eigene Grenzen gegenüber dem Pflegebedürftigen, Verwandten und Dienstleistern vertrittst.',
    lessons: [
      {
        id: 'w3_u1_grenzen_kommunizieren',
        weekNumber: 3,
        unitNumber: 1,
        category: 'cognitive_exercise',
        categoryLabel: 'Kognitive Übung · 5 Min.',
        durationMinutes: 5,
        title: 'Das „Ja zur Person, Nein zur Überforderung“-Prinzip',
        subtitle: 'Konkrete Formulierungshilfen für Grenzen im Pflegealltag.',
        clinicalGoal: 'Sicheres Kommunizieren von zeitlichen und körperlichen Grenzen ohne Rechtfertigungsdruck.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Warum Grenzen die Pflegebeziehung schützen',
          psychoLead: 'Ohne Grenzen entsteht heimlicher Groll – mit klaren Grenzen bleibt echte Zuwendung möglich.',
          psychoParagraphs: [
            'Viele Angehörige sagen aus Sorge vor Konflikten zehnmal „Ja“, obwohl sie innerlich längst „Nein“ spüren. Irgendwann entlädt sich die angestaute Erschöpfung dann in einem Vorwurf.',
            'Frühzeitige, ruhige Grenzen verhindern genau diese Eskalation.',
          ],
          psychoTakeaway: 'Eine ruhig ausgesprochene Grenze ist ein Akt der Ehrlichkeit und Beziehungspflege.',
          psychoQuestion: 'Gegenüber wem fällt dir das Abgrenzen aktuell am schwersten?',
          psychoOptions: [
            {
              id: 'w3_u1_s1_opt1',
              label: 'Gegenüber der pflegebedürftigen Person selbst',
              description: 'Wenn Wünsche oder Rufe keine Pause zulassen.',
              therapeuticFeedback: 'Gerade aus Nähe und Mitgefühl fällt ein ruhiges „Ich komme in 20 Minuten“ oft schwer – ist aber lernbar.',
            },
            {
              id: 'w3_u1_s1_opt2',
              label: 'Gegenüber anderen Familienmitgliedern mit guten Ratschlägen',
              description: 'Verwandte, die wenig mithelfen, aber vieles kommentieren.',
              therapeuticFeedback: 'Hier hilft klare Aufgabenverteilung statt endloser Rechtfertigung.',
            },
            {
              id: 'w3_u1_s1_opt3',
              label: 'Gegenüber Beruf, Nachbarn oder zusätzlichen Verpflichtungen',
              description: 'Alle erwarten, dass du neben der Pflege wie gewohnt funktionierst.',
              therapeuticFeedback: 'Dein Umfeld sieht oft nicht, wie viel unsichtbare Arbeit häusliche Pflege bedeutet.',
            },
          ],
          exerciseTitle: 'Drei fertige KVT-Abgrenzungssätze für deinen Alltag',
          exerciseLead: 'Gute Abgrenzung ist kurz, freundlich und kommt ohne lange Entschuldigungen aus.',
          exerciseParagraphs: [
            'Wähle einen Satz aus, der sich für deine aktuelle Situation stimmig anfühlt und den du diese Woche wörtlich nutzen kannst.',
          ],
          exerciseTakeaway: 'Je kürzer und ruhiger deine Begründung, desto klarer wird deine Grenze respektiert.',
          exerciseQuestion: 'Welchen Satz probierst du in dieser Woche bewusst aus?',
          exerciseOptions: [
            {
              id: 'w3_u1_s2_opt1',
              label: '„Ich sehe, dass dir das wichtig ist. Ich trinke jetzt meinen Tee aus und kümmere mich um 15 Uhr darum.“',
              description: 'Wertschätzung + klare zeitliche Grenze.',
              therapeuticFeedback: 'Verbindet Verlässlichkeit (15 Uhr) mit einem geschützten Pausenfenster.',
            },
            {
              id: 'w3_u1_s2_opt2',
              label: '„Das schaffe ich körperlich allein nicht mehr sicher – dafür nutzen wir den Entlastungsdienst.“',
              description: 'Klare Grenze bei körperlicher oder zeitlicher Überlastung.',
              therapeuticFeedback: 'Beruft sich auf Sicherheit statt auf Diskussion.',
            },
            {
              id: 'w3_u1_s2_opt3',
              label: '„Wenn du dir das anders wünschst, übernimm diesen Teil gern am Donnerstag selbst.“',
              description: 'Souveräne Antwort auf Ratschläge aus der Verwandtschaft.',
              therapeuticFeedback: 'Verwandelt Kritik von außen sofort in eine konkrete Einladung zur Mithilfe.',
            },
          ],
          reflectionTitle: 'Reaktionen gelassen aushalten',
          reflectionLead: 'Wenn du neue Grenzen setzt, reagiert dein Umfeld anfangs manchmal überrascht.',
          reflectionParagraphs: [
            'Lass dich von kurzem Murren nicht sofort wieder von deiner Grenze abbringen. Nach wenigen Tagen wird die neue Regel zur beruhigenden Gewohnheit.',
          ],
          reflectionTakeaway: 'Du darfst die kurzfristige Enttäuschung eines anderen Menschen aushalten, um deine Gesundheit zu schützen.',
          reflectionQuestion: 'Was hilft dir, bei deiner gesetzten Grenze ruhig zu bleiben?',
          reflectionOptions: [
            {
              id: 'w3_u1_s3_opt1',
              label: 'Ich wiederhole meinen Satz ruhig, ohne mich in Streit verwickeln zu lassen.',
              description: 'Technik der freundlichen Schallplatte.',
              therapeuticFeedback: 'Eine bewährte verhaltenstherapeutische Kommunikationstechnik.',
            },
            {
              id: 'w3_u1_s3_opt2',
              label: 'Ich erinnere mich daran, dass meine Grenze unserer langfristigen Pflege dient.',
              description: 'Blick auf das große Ganze.',
              therapeuticFeedback: 'Langfristige Stabilität schlägt kurzfristiges Nachgeben.',
            },
            {
              id: 'w3_u1_s3_opt3',
              label: 'Ich starte mit einer kleinen, gut machbaren 15-Minuten-Grenze.',
              description: 'Schrittweiser Aufbau von Selbstwirksamkeit.',
              therapeuticFeedback: 'Kleine Erfolge machen Mut für größere Schritte.',
            },
          ],
        }),
      },
      {
        id: 'w3_u2_feste_pausenzeit',
        weekNumber: 3,
        unitNumber: 2,
        category: 'reflection_check',
        categoryLabel: 'Reflexions-Check · 5 Min.',
        durationMinutes: 5,
        title: 'Die geschützte „Dienstfrei-Insel“ im Tagesplan',
        subtitle: 'Wie du eine verlässliche tägliche Ruhezeit vereinbarst und absicherst.',
        clinicalGoal: 'Etablierung einer vorhersagbaren täglichen Regenerationszeit.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Vorhersagbarkeit beruhigt beide Seiten',
          psychoLead: 'Auch pflegebedürftige Menschen profitieren von klaren, wiederkehrenden Tagesstrukturen.',
          psychoParagraphs: [
            'Wenn angekündigt ist: „Zwischen 13:30 und 14:15 Uhr ist unsere gemeinsame Mittagsruhe, außer es brennt“, stellt sich oft auch beim Pflegebedürftigen mehr Ruhe ein als bei unklarer Dauerverfügbarkeit.',
          ],
          psychoTakeaway: 'Feste Ruhezeiten entlasten das Nervensystem deutlich stärker als zufällige Pausen.',
          psychoQuestion: 'Welches Tagesfenster eignet sich bei dir am besten für eine geschützte Ruhe-Insel?',
          psychoOptions: [
            {
              id: 'w3_u2_s1_opt1',
              label: 'Mittags nach dem Essen (ca. 20–30 Minuten)',
              description: 'Natürliches biologisches Ruhefenster.',
              therapeuticFeedback: 'Ideal, weil oft auch der Pflegebedürftige nach dem Mittagessen ruht.',
            },
            {
              id: 'w3_u2_s1_opt2',
              label: 'Am späten Nachmittag vor dem Abendprogramm',
              description: 'Bewusster Übergang in den ruhigeren Abend.',
              therapeuticFeedback: 'Hilft hervorragend, die Anspannung des Tages vor dem Abend abzustreifen.',
            },
            {
              id: 'w3_u2_s1_opt3',
              label: 'Abends ab einer festen Uhrzeit (keine Bürokratie/Pflegegespräche mehr)',
              description: 'Schutz des Nachtschlafs.',
              therapeuticFeedback: 'Ein fester „Feierabend“ für Sorgen- und Antragsthemen schützt deinen Schlaf.',
            },
          ],
          exerciseTitle: 'Deine Ruhe-Insel konkret absichern',
          exerciseLead: 'Was brauchst du, damit diese 20–30 Minuten wirklich ungestört gelingen?',
          exerciseParagraphs: [
            'Kläre vorab die Grundbedürfnisse (Toilettengang, Getränk in Reichweite, ggf. Hausnotruf-Knopf) – und ziehe dich dann räumlich kurz zurück.',
          ],
          exerciseTakeaway: 'Gute Vorbereitung vor der Pause verhindert Unterbrechungen während der Pause.',
          exerciseQuestion: 'Welcher Vorbereitungs-Check sichert deine Pause am besten ab?',
          exerciseOptions: [
            {
              id: 'w3_u2_s2_opt1',
              label: 'Getränk bereitstellen, Toilette klären & Pause freundlich ankündigen',
              description: 'Präventiver 2-Minuten-Check.',
              therapeuticFeedback: 'Reduziert Zwischenrufe in der Ruhezeit erfahrungsgemäß um über die Hälfte.',
            },
            {
              id: 'w3_u2_s2_opt2',
              label: 'Eigenes Smartphone auf „Nicht stören“ (nur echte Notfallkontakte durchlassen)',
              description: 'Schutz vor digitalen Störungen von außen.',
              therapeuticFeedback: 'Wichtig, damit die Pause nicht durch Nachrichten oder Anrufe Dritter verpufft.',
            },
            {
              id: 'w3_u2_s2_opt3',
              label: 'Einen festen Sessel oder anderen Raum als „Pausen-Ort“ nutzen',
              description: 'Räumliche Trennung vom Pflegegeschehen.',
              therapeuticFeedback: 'Ein eigener Platz signalisiert deinem Gehirn schneller: Jetzt darf ich loslassen.',
            },
          ],
          reflectionTitle: 'Abschluss von Woche 3',
          reflectionLead: 'Du hast konkrete Werkzeuge für gesunde Abgrenzung in der Hand.',
          reflectionParagraphs: [
            'Jede klare Grenze, die du heute freundlich setzt, schenkt dir Kraft für die kommenden Monate.',
          ],
          reflectionTakeaway: 'Grenzen trennen nicht – sie halten die Beziehung tragfähig.',
          reflectionQuestion: 'Wie sicher fühlst du dich mit deinem Abgrenzungs-Satz für diese Woche?',
          reflectionOptions: [
            {
              id: 'w3_u2_s3_opt1',
              label: 'Gut gerüstet – der Satz ist klar und respektvoll.',
              description: 'Bereit für die Umsetzung im Alltag.',
              therapeuticFeedback: 'Sehr gut. Sprich ihn ruhig und selbstverständlich aus.',
            },
            {
              id: 'w3_u2_s3_opt2',
              label: 'Noch etwas ungewohnt, aber ich werde es im Kleinen üben.',
              description: 'Realistischer, ehrlicher Übungsschritt.',
              therapeuticFeedback: 'Ungewohntheit beim Üben neuer Gewohnheiten ist völlig normal.',
            },
            {
              id: 'w3_u2_s3_opt3',
              label: 'Ich starte zuerst mit der fest angekündigten 20-Minuten-Mittagsruhe.',
              description: 'Konkreter struktureller Einstieg.',
              therapeuticFeedback: 'Ein hervorragender, alltagstauglicher Startpunkt.',
            },
          ],
        }),
      },
      {
        id: 'w3_u3_familien_grenzen',
        weekNumber: 3,
        unitNumber: 3,
        category: 'cognitive_exercise',
        categoryLabel: 'Alltags-Transfer · 5 Min.',
        durationMinutes: 5,
        title: 'Grenzen in der Familie setzen ohne Rechtfertigungsschleifen',
        subtitle: 'Wie du dich vor ungebetenen Ratschlägen und überzogenen Erwartungen aus dem Umfeld schützt.',
        clinicalGoal: 'Abbau von Rechtfertigungszwang (JADE-Regel: Nicht rechtfertigen, argumentieren, verteidigen, erklären).',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Die Rechtfertigungs-Falle im Familiensystem',
          psychoLead: 'Wer sich für jede Pause zehn Minuten lang rechtfertigt, lädt andere unbewusst dazu ein, über die Berechtigung der Pause zu diskutieren.',
          psychoParagraphs: [
            'In der Kommunikationspsychologie gilt die JADE-Regel: Verzichte bei gesunden Grenzen auf übermäßiges Rechtfertigen, Argumentieren, Verteidigen oder Erklären.',
            'Eine klare Information („Ich bin am Donnerstagabend nicht da, der Pflegedienst übernimmt“) wirkt souveräner als eine lange Bitte um Erlaubnis.',
          ],
          psychoTakeaway: 'Du brauchst als erwachsene Pflegeperson keine Genehmigung Dritter für deine Erholung.',
          psychoQuestion: 'In welcher Situation gerätst du am ehesten in unnötige Rechtfertigungen?',
          psychoOptions: [
            {
              id: 'w3_u3_s1_opt1',
              label: 'Wenn Verwandte fragen, warum ich einen Termin oder Besuch nicht auch noch schaffe',
              description: 'Erwartungsdruck aus der Familie.',
              therapeuticFeedback: 'Ein kurzes „Das passt diese Woche nicht in meinen Kräfteplan“ genügt vollkommen.',
            },
            {
              id: 'w3_u3_s1_opt2',
              label: 'Wenn der Pflegebedürftige hinterfragt, warum ich außer Haus gehe',
              description: 'Rechtfertigung für eigene Wege.',
              therapeuticFeedback: 'Benenne ruhig die Uhrzeit deiner Rückkehr statt dich zu entschuldigen.',
            },
            {
              id: 'w3_u3_s1_opt3',
              label: 'Wenn Außenstehende meinen, wie man die Pflege „noch besser“ machen müsste',
              description: 'Klugscheißer-Ratschläge von der Seitenlinie.',
              therapeuticFeedback: 'Wer den Alltag nicht trägt, kann ihn auch nicht beurteilen.',
            },
          ],
          exerciseTitle: 'Reflexions- & Schreibübung: Dein kurzer, klarer Grenz-Satz',
          exerciseLead: 'Formuliere eine Grenze als freundliche Tatsache statt als Entschuldigung.',
          exerciseParagraphs: [
            'Streiche Wörter wie „leider“, „eigentlich“ oder „es tut mir schrecklich leid“ aus deiner Grenzsetzung.',
          ],
          exerciseTakeaway: 'Freundliche Klarheit ohne Entschuldigung schafft Respekt.',
          exerciseQuestion: 'Welche klare Formulierung übernimmst du für dein Umfeld?',
          exerciseOptions: [
            {
              id: 'w3_u3_s2_opt1',
              label: '„Ich habe das für uns so entschieden, damit meine Kraft langfristig reicht.“',
              description: 'Selbstbewusste Ansage bei Entscheidungen.',
              therapeuticFeedback: 'Beendet fruchtlose Grundsatzdiskussionen sofort.',
            },
            {
              id: 'w3_u3_s2_opt2',
              label: '„Heute übernehme ich das nicht mehr – wir schauen uns das morgen Vormittag an.“',
              description: 'Zeitliche Abgrenzung am Abend.',
              therapeuticFeedback: 'Schützt deinen Feierabend ohne Konflikt.',
            },
            {
              id: 'w3_u3_s2_opt3',
              label: '„Danke für deinen Hinweis – wenn du möchtest, kannst du diesen Punkt gern übernehmen.“',
              description: 'Spiegelung bei Ratschlägen Dritter.',
              therapeuticFeedback: 'Entlarvt wohlfeile Ratschläge sofort freundlich und bestimmt.',
            },
          ],
          reflectionTitle: 'Alltags-Transfer: Eine Grenze ohne „Sorry“ aussprechen',
          reflectionLead: 'Setze in dieser Woche mindestens einmal eine Grenze ohne vorangestellte Entschuldigung.',
          reflectionParagraphs: [
            'Achte dabei auf eine ruhige, warme Stimme und einen festen Stand.',
          ],
          reflectionTakeaway: 'Klarheit in der Stimme ersetzt zehn Sätze Erklärung.',
          reflectionQuestion: 'Welchen Transfer-Schritt setzt du diese Woche um?',
          reflectionOptions: [
            {
              id: 'w3_u3_s3_opt1',
              label: 'Ich kündige meine nächste Pause als feste Information an, nicht als Frage.',
              description: 'Souveräne Pausenankündigung.',
              therapeuticFeedback: 'Ein starker Abschluss für Woche 3!',
            },
            {
              id: 'w3_u3_s3_opt2',
              label: 'Ich lasse beim nächsten „Nein“ jede lange Rechtfertigung weg.',
              description: 'JADE-Regel praktisch üben.',
              therapeuticFeedback: 'Spart dir sofort emotionale Energie.',
            },
            {
              id: 'w3_u3_s3_opt3',
              label: 'Ich binde bei Ratschlägen aus der Familie das Gegenüber direkt mit einer Aufgabe ein.',
              description: 'Verantwortung fair spiegeln.',
              therapeuticFeedback: 'Sorgt für faire Verhältnisse im Familiensystem.',
            },
          ],
        }),
      },
    ],
  },
  {
    weekNumber: 4,
    title: 'Schlaf & Grübelstopp am Abend',
    subtitle: 'Abendliche Sorgenschleifen durchbrechen und trotz nächtlicher Pflegebereitschaft Erholung finden.',
    clinicalFocus: 'Kognitive Insomnie-Techniken (KVT-I), Grübelstuhl-Methode & Schlafhygiene bei Pflege',
    summary:
      'Viele pflegende Angehörige liegen abends wach, weil das Gedankenkarussell („Was, wenn es schlimmer wird?“) erst im Dunkeln anläuft. In Woche 4 lernst du klinisch bewährte KVT-I-Techniken zum Grübelstopp.',
    lessons: [
      {
        id: 'w4_u1_gruebelstopp',
        weekNumber: 4,
        unitNumber: 1,
        category: 'cognitive_exercise',
        categoryLabel: 'Kognitive Übung · 5 Min.',
        durationMinutes: 5,
        title: 'Das Abend-Parkplatz-Protokoll gegen nächtliches Grübeln',
        subtitle: 'Warum unser Gehirn nachts keine Probleme lösen kann – und wie du Sorgen vor dem Bett ablegst.',
        clinicalGoal: 'Externalisierung von Zukunftsängsten und Trennung von Bett und Problemlösen.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Warum Sorgen nachts um 2 Uhr dreimal größer wirken',
          psychoLead: 'Im Liegen und im Dunkeln ist das rationale Kontrollzentrum im Gehirn gedämpft, während das Angstzentrum aktiv bleibt.',
          psychoParagraphs: [
            'Deshalb führt nächtliches Nachdenken über Pflegegrad, Finanzen oder Krankheitsverlauf fast nie zu einer Lösung, sondern nur zu Katastrophenbildern (Grübel-Schleife).',
            'In der Kognitiven Verhaltenstherapie bei Schlafstörungen gilt die Grundregel: Problemlösen gehört an den Tisch bei Tageslicht – niemals ins Kopfkissen.',
          ],
          psychoTakeaway: 'Nachts gedachte Sorgen sind keine Lösungen, sondern Schlaf-Räuber.',
          psychoQuestion: 'Welche Gedanken halten dich abends oder nach nächtlichen Einsätzen am ehesten wach?',
          psychoOptions: [
            {
              id: 'w4_u1_s1_opt1',
              label: 'Sorgen um die Zukunft („Wie lange schaffe ich das noch?“)',
              description: 'Zukunftsängste im Halbdunkeln.',
              therapeuticFeedback: 'Zukunftsfragen lassen sich nachts um 2 Uhr nicht beantworten – sie brauchen einen festen Platz am Tag.',
            },
            {
              id: 'w4_u1_s1_opt2',
              label: 'To-do-Listen für morgen (Arzttermine, Medikamente, Anträge)',
              description: 'Das Gehirn versucht, nichts zu vergessen.',
              therapeuticFeedback: 'Sobald Aufgaben schriftlich auf Papier stehen, hört das Gehirn auf, sie im Kurzzeitgedächtnis wachzuhalten.',
            },
            {
              id: 'w4_u1_s1_opt3',
              label: 'Lauschen auf Geräusche aus dem Nebenzimmer',
              description: 'Halbschlaf in Habachtstellung.',
              therapeuticFeedback: 'Technische Hilfen (Babyfon mit klarer Schwelle, Bewegungsmelder, Hausnotruf) können das eigene Ohr entlasten.',
            },
          ],
          exerciseTitle: 'Übung: Der schriftliche Sorgen-Tresor um 19 Uhr',
          exerciseLead: 'Wir geben deinen Sorgen einen festen, begrenzten Termin vor dem Abend.',
          exerciseParagraphs: [
            'Nimm dir am frühen Abend 5 Minuten Zeit, schreibe alle offenen Punkte für morgen auf einen Zettel und lege den Stift darauf. Sage dir bewusst: „Für heute ist die Planung abgeschlossen.“',
            'Wenn der Gedanke nachts im Bett wiederkommt, antworte ihm ruhig: „Du stehst bereits auf meinem Zettel für morgen 10 Uhr. Jetzt ist Schlafenszeit.“',
          ],
          exerciseTakeaway: 'Was aufgeschrieben außerhalb des Schlafzimmers liegt, muss dein Kopf nachts nicht festhalten.',
          exerciseQuestion: 'Wie setzt du den Abend-Abschluss heute für dich um?',
          exerciseOptions: [
            {
              id: 'w4_u1_s2_opt1',
              label: 'Ich lege einen Notizblock in die Küche / ins Wohnzimmer für die 3 Punkte von morgen.',
              description: 'Schriftliches Auslagern vor dem Zubettgehen.',
              therapeuticFeedback: 'Sehr wirkungsvoll – wichtig ist, dass der Block außerhalb des Schlafzimmers bleibt.',
            },
            {
              id: 'w4_u1_s2_opt2',
              label: 'Ich nutze nachts den Stopp-Satz: „Nachts löse ich keine Tagesprobleme.“',
              description: 'Kognitive Unterbrechung beim Aufwachen.',
              therapeuticFeedback: 'Kurz, klar und entlastend bei nächtlichem Erwachen.',
            },
            {
              id: 'w4_u1_s2_opt3',
              label: 'Ich schalte 45 Minuten vor dem Schlafen alle Pflege- und Kassenthemen ab.',
              description: 'Mentale Pufferzone vor der Nacht.',
              therapeuticFeedback: 'Diese Pufferzone senkt den Cortisolspiegel rechtzeitig vor dem Einschlafen.',
            },
          ],
          reflectionTitle: 'Ruhe statt Schlafzwang',
          reflectionLead: 'Selbst wenn deine Nacht durch Pflegeeinsätze unterbrochen wird: Auch ruhiges Liegen mit entspanntem Atem regeneriert den Körper.',
          reflectionParagraphs: [
            'Setze dich nachts nicht mit dem Blick auf den Wecker unter Druck („Ich muss jetzt sofort wieder einschlafen“). Dreh die Uhr weg und gönne deinem Körper ruhige Muskelentspannung.',
          ],
          reflectionTakeaway: 'Den Wecker wegzudrehen nimmt sofort den leistungsbezogenen Einschlafdruck.',
          reflectionQuestion: 'Welche kleine Schlaf-Entlastung richtest du dir heute Abend ein?',
          reflectionOptions: [
            {
              id: 'w4_u1_s3_opt1',
              label: 'Uhr / Smartphone nachts außer Sichtweite drehen',
              description: 'Kein nächtliches Minuten-Zählen mehr.',
              therapeuticFeedback: 'Eine der wirksamsten Sofortmaßnahmen aus der klinischen Schlafmedizin.',
            },
            {
              id: 'w4_u1_s3_opt2',
              label: 'Offene To-dos am frühen Abend auf Papier parken',
              description: 'Kopf frei vor dem Zubettgehen.',
              therapeuticFeedback: 'Entlastet das Arbeitsgedächtnis spürbar.',
            },
            {
              id: 'w4_u1_s3_opt3',
              label: 'Nach einem nächtlichen Pflegeeinsatz 3x ruhig im 4-6-Rhythmus ausatmen',
              description: 'Schnelleres Herunterfahren nach dem Aufstehen.',
              therapeuticFeedback: 'Hilft dem Kreislauf, nach dem Einsatz rasch wieder in den Ruhemodus zu gleiten.',
            },
          ],
        }),
      },
      {
        id: 'w4_u2_abend_ritual',
        weekNumber: 4,
        unitNumber: 2,
        category: 'reflection_check',
        categoryLabel: 'Reflexions-Check · 5 Min.',
        durationMinutes: 5,
        title: 'Der 3-Dinge-Tagesabschluss für innere Ruhe',
        subtitle: 'Den Blick am Abend von dem, was fehlte, auf das lenken, was heute gelungen ist.',
        clinicalGoal: 'Korrektur des negativen Aufmerksamkeitsfokus vor dem Einschlafen.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Der Negativitäts-Bias am Abend',
          psychoLead: 'Am Ende eines Pflegetages erinnert sich unser Gehirn oft nur an die zwei Dinge, die schwierig waren – und übersieht die zwanzig Handgriffe, die gut geklappt haben.',
          psychoParagraphs: [
            'Durch eine kurze, realistische Würdigung des Tages schließt dein Gehirn den Tag mit einem Gefühl von Selbstwirksamkeit statt mit Mangel ab.',
          ],
          psychoTakeaway: 'Was du heute geleistet hast, verdient am Abend deine eigene Anerkennung.',
          psychoQuestion: 'Worauf schaust du abends bisher meistens zurück?',
          psychoOptions: [
            {
              id: 'w4_u2_s1_opt1',
              label: 'Auf das, was noch unerledigt geblieben ist',
              description: 'Fokus auf offene Punkte.',
              therapeuticFeedback: 'In einer Pflegesituation ist nie „alles“ fertig – deshalb braucht es einen bewussten Tagesschlussstrich.',
            },
            {
              id: 'w4_u2_s1_opt2',
              label: 'Auf Momente, in denen ich müde oder ungeduldig war',
              description: 'Selbstkritischer Rückblick.',
              therapeuticFeedback: 'Ab heute stellen wir diesem kritischen Blick bewusst gegenüber, was du trotz Müdigkeit getragen hast.',
            },
            {
              id: 'w4_u2_s1_opt3',
              label: 'Auf die Sorge, wie der nächste Tag wird',
              description: 'Voraus-Sorgen am Abend.',
              therapeuticFeedback: 'Der morgige Tag wird erst morgen gelebt – heute Abend darfst du landen.',
            },
          ],
          exerciseTitle: 'Dein heutiger Tagesschlussstrich',
          exerciseLead: 'Benenne eine einzige Sache, die du heute trotz aller Anforderungen bewältigt hast.',
          exerciseParagraphs: [
            'Es muss nichts Großes sein: Ein gekochtes Essen, ein ruhiges Wort, ein erledigtes Formular oder das Lesen dieser Übung.',
          ],
          exerciseTakeaway: 'Jeder bewältigte Pflegetag ist eine beachtliche Leistung.',
          exerciseQuestion: 'Welchen Satz schenkst du dir heute zum Tagesabschluss?',
          exerciseOptions: [
            {
              id: 'w4_u2_s2_opt1',
              label: '„Ich habe heute vieles getragen – jetzt darf der Tag gut sein.“',
              description: 'Ruhige Würdigung der eigenen Tagesleistung.',
              therapeuticFeedback: 'Ein wohltuender, warmer Schlusspunkt für heute.',
            },
            {
              id: 'w4_u2_s2_opt2',
              label: '„Nicht alles war leicht, aber ich bin drangeblieben.“',
              description: 'Ehrliche Anerkennung bei schweren Tagen.',
              therapeuticFeedback: 'Gerade an zähen Tagen zählt das Dranbleiben doppelt.',
            },
            {
              id: 'w4_u2_s2_opt3',
              label: '„Ich habe heute auch für mich selbst 5 Minuten Raum geschaffen.“',
              description: 'Würdigung deiner Selbstfürsorge.',
              therapeuticFeedback: 'Jede investierte Minute in deine Stabilität zahlt sich aus.',
            },
          ],
          reflectionTitle: 'Abschluss von Woche 4',
          reflectionLead: 'Das erste Drittel deines 12-Wochen-Pfads ist geschafft.',
          reflectionParagraphs: [
            'Du kennst nun die wichtigsten Akut-Werkzeuge für dein Nervensystem, gegen Schuldgefühle, für gesunde Grenzen und für ruhigere Abende.',
          ],
          reflectionTakeaway: 'Beständigkeit in kleinen Schritten verändert das Belastungserleben nachhaltig.',
          reflectionQuestion: 'Welches Werkzeug aus den ersten 4 Wochen hilft dir bisher am meisten?',
          reflectionOptions: [
            {
              id: 'w4_u2_s3_opt1',
              label: 'Die 4-6-Atembremse und der 90-Sekunden-Reset',
              description: 'Körperliche Beruhigung im Alltag.',
              therapeuticFeedback: 'Dein verlässlichster Anker in jedem Akutmoment.',
            },
            {
              id: 'w4_u2_s3_opt2',
              label: 'Der faire Blick gegen überhöhte Schuldgefühle',
              description: 'Innere Entlastung vom Perfektionszwang.',
              therapeuticFeedback: 'Spart jeden Tag enorme emotionale Energie.',
            },
            {
              id: 'w4_u2_s3_opt3',
              label: 'Klare Abgrenzungssätze und das Abend-Parkplatz-Protokoll',
              description: 'Struktureller Schutz für Pausen und Schlaf.',
              therapeuticFeedback: 'Struktur schützt deine Kraftreserven dauerhaft.',
            },
          ],
        }),
      },
      {
        id: 'w4_u3_nachtwache_entlastung',
        weekNumber: 4,
        unitNumber: 3,
        category: 'cognitive_exercise',
        categoryLabel: 'Alltags-Transfer · 5 Min.',
        durationMinutes: 5,
        title: 'Nächtliche Rufbereitschaft & Durchschlaf-Architektur',
        subtitle: 'Wie du trotz nächtlicher Pflegeeinsätze schneller wieder in den Tiefschlaf findest.',
        clinicalGoal: 'Reduktion nächtlicher Wachliegezeiten nach Pflegeeinsätzen (Stimuluskontrolle & Lichthygiene).',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Warum grelles Licht nachts deinen Schlaf für Stunden blockiert',
          psychoLead: 'Wenn du bei einem nächtlichen Toilettengang oder Ruf das helle Deckenlicht einschaltest, stoppt dein Gehirn sofort die Melatonin-Ausschüttung.',
          psychoParagraphs: [
            'In der Schlafmedizin für Pflegende nutzen wir deshalb „gedimmte Einsatz-Routinen“: Warmes Orientierungslicht (Steckdosen-Nachtlicht), minimale Ansprache und ruhige Bewegungen halten dein eigenes Gehirn im Schlafmodus.',
          ],
          psychoTakeaway: 'Gedimmtes Licht und stille Routinen beim Nachteinsatz verkürzen deine Wiedereinschlafzeit um mehr als die Hälfte.',
          psychoQuestion: 'Was erschwert dir das Wiedereinschlafen nach nächtlichen Unterbrechungen am meisten?',
          psychoOptions: [
            {
              id: 'w4_u3_s1_opt1',
              label: 'Helles Licht und komplettes Hochfahren des Kreislaufs beim Aufstehen',
              description: 'Körper schaltet sofort auf Tagbetrieb.',
              therapeuticFeedback: 'Warmton-Orientierungslichter im Flur und Bad verhindern diesen Melatonin-Abbruch.',
            },
            {
              id: 'w4_u3_s1_opt2',
              label: 'Ärger oder Sorge, wie müde ich am nächsten Morgen sein werde',
              description: 'Sekundärer Stress über den Schlafverlust.',
              therapeuticFeedback: 'Der Ärger über das Wachsein hält wacher als der Einsatz selbst – ruhige Akzeptanz senkt den Puls.',
            },
            {
              id: 'w4_u3_s1_opt3',
              label: 'Ungewissheit, ob gleich der nächste Ruf kommt',
              description: 'Wachliegen in Habachtstellung.',
              therapeuticFeedback: 'Klare technische Hilfsmittel (Sensormatte, Babyfon, Hausnotruf) erlauben dem Kopf das Loslassen.',
            },
          ],
          exerciseTitle: 'Reflexions- & Schreibübung: Dein Nacht-Schutzplan',
          exerciseLead: 'Plane eine konkrete Entlastung für deine nächste Nacht.',
          exerciseParagraphs: [
            'Überlege, welche technische oder räumliche Anpassung (Orientierungslicht, Wasser am Bett, Wechsel bei Nachtschichten am Wochenende) deine Nachtruhe ab sofort schützt.',
          ],
          exerciseTakeaway: 'Gute Nacht-Architektur schützt deinen Tiefschlaf auch bei Pflegebedarf.',
          exerciseQuestion: 'Welche Maßnahme setzt du für ruhigere Nächte um?',
          exerciseOptions: [
            {
              id: 'w4_u3_s2_opt1',
              label: 'Warmes Orientierungslicht nutzen und nachts nur im Flüsterton sprechen',
              description: 'Schlaf-Modus für beide Seiten bewahren.',
              therapeuticFeedback: 'Hält auch den Pflegebedürftigen in der nächtlichen Ruhe.',
            },
            {
              id: 'w4_u3_s2_opt2',
              label: 'Nach der Rückkehr ins Bett dreimal lang im 4-6-Rhythmus ausatmen statt auf die Uhr zu schauen',
              description: 'Vegetatives Wiedereinschlaf-Signal.',
              therapeuticFeedback: 'Bringt die Herzfrequenz in wenigen Minuten zurück auf Schlafniveau.',
            },
            {
              id: 'w4_u3_s2_opt3',
              label: 'Nächtliche Einsätze im 10–14-Tage-Pflegetagebuch (Modul 3/4) dokumentieren',
              description: 'Wichtig für die Pflegegrad-Begutachtung.',
              therapeuticFeedback: 'Nächtlicher Hilfebedarf ist ein zentrales Kriterium beim Medizinischen Dienst!',
            },
          ],
          reflectionTitle: 'Alltags-Transfer: Heute Abend vor dem Lichtlöschen',
          reflectionLead: 'Bereite das Schlafumfeld heute schon vor dem Zubettgehen ruhig vor.',
          reflectionParagraphs: [
            'Ein vorbereitetes Umfeld gibt deinem Nervensystem die Sicherheit, tief loszulassen.',
          ],
          reflectionTakeaway: 'Jede geschützte Schlafstunde ist direkte Medizin für deine Nerven.',
          reflectionQuestion: 'Welchen Transfer-Schritt setzt du heute Abend um?',
          reflectionOptions: [
            {
              id: 'w4_u3_s3_opt1',
              label: 'Wecker wegdrehen und gedimmtes Nachtlicht für eventuelle Einsätze bereitstellen.',
              description: 'Sofortige Schlafhygiene.',
              therapeuticFeedback: 'Woche 4 ist damit vollständig verankert!',
            },
            {
              id: 'w4_u3_s3_opt2',
              label: 'Sorgen-Tresor auf Papier bis 19 Uhr abschließen.',
              description: 'Grübelstopp vor der Nacht.',
              therapeuticFeedback: 'Schenkt deinem Kopf echte Nachtruhe.',
            },
            {
              id: 'w4_u3_s3_opt3',
              label: 'Morgen nach einer unruhigen Nacht bewusst das Tempo drosseln.',
              description: 'Selbstfreundlicher Ausgleich.',
              therapeuticFeedback: 'Schützt dich zuverlässig vor Überforderung.',
            },
          ],
        }),
      },
    ],
  },
  {
    weekNumber: 5,
    title: 'Rollenwechsel verstehen: Kind/Partner vs. Pflegeperson',
    subtitle: 'Den schmerzhaften Wandel der Beziehung einordnen und die eigene Identität bewahren.',
    clinicalFocus: 'Rollenkonflikt-Bewältigung & Erhalt der personalen Identität jenseits der Pflegerolle',
    summary:
      'Wenn aus Tochter, Sohn oder Lebenspartner plötzlich die verantwortliche Pflegekraft wird, verändert sich das gesamte Beziehungsgefüge. Woche 5 hilft dir, diesen Rollenwechsel emotional gesund zu gestalten.',
    lessons: [
      {
        id: 'w5_u1_rollenkonflikt',
        weekNumber: 5,
        unitNumber: 1,
        category: 'psychoeducation',
        categoryLabel: 'Psychoedukation · 5 Min.',
        durationMinutes: 5,
        title: 'Wenn Nähe und Pflegeorganisation aufeinanderprallen',
        subtitle: 'Warum der Wechsel zwischen Familienmitglied und Kümmerer innerlich zerreißt.',
        clinicalGoal: 'Normalisierung von Rollenambivalenz und bewusste Trennung von Pflege- und Beziehungszeit.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Die doppelte Rolle verstehen',
          psychoLead: 'Früher wart ihr Eltern und Kind oder gleichberechtigte Partner – heute musst du oft anleiten, kontrollieren oder entscheiden.',
          psychoParagraphs: [
            'Dieser Rollenwechsel (Parentifizierung bei Kindern bzw. Asymmetrie bei Partnern) löst auf beiden Seiten oft Trauer, Scham oder Widerstand aus.',
            'Wenn dein Angehöriger deinen Rat ablehnt, wehrt er sich meist nicht gegen dich als Mensch, sondern gegen den schmerzhaften Verlust seiner früheren Unabhängigkeit.',
          ],
          psychoTakeaway: 'Widerstand in der Pflege gilt fast immer dem Autonomieverlust – nicht deiner Person.',
          psychoQuestion: 'Was belastet dich am veränderten Rollenverhältnis aktuell am meisten?',
          psychoOptions: [
            {
              id: 'w5_u1_s1_opt1',
              label: 'Dass ich für meine Eltern/Partner plötzlich Entscheidungen treffen muss',
              description: 'Ungewohnte Verantwortung und Führungsrolle.',
              therapeuticFeedback: 'Eine große Last. Hilfreich ist es, dem Angehörigen kleine Wahlmöglichkeiten im Alltag zu belassen.',
            },
            {
              id: 'w5_u1_s1_opt2',
              label: 'Dass kaum noch normale Gespräche wie früher stattfinden – alles dreht sich um Krankheit',
              description: 'Verlust der früheren unbeschwerten Beziehung.',
              therapeuticFeedback: 'Umso wichtiger sind kurze, pflegefreie Momente (z. B. gemeinsam Musik hören oder ein Foto anschauen).',
            },
            {
              id: 'w5_u1_s1_opt3',
              label: 'Dass ich mich selbst nur noch als „Pflegekraft“ und kaum noch als eigene Person erlebe',
              description: 'Verschmelzung mit der Pflegerolle.',
              therapeuticFeedback: 'Deine Identität besteht aus viel mehr als nur Pflege – wir schützen deine eigenen Lebensbereiche.',
            },
          ],
          exerciseTitle: 'Den „Pflege-Hut“ bewusst auf- und absetzen',
          exerciseLead: 'Trenne innerlich zwischen deiner Aufgabe als Kümmerer und deinem eigenen Leben.',
          exerciseParagraphs: [
            'Überlege dir ein kleines äußeres Signal (z. B. Kleidung wechseln, Hände kalt abspülen, Unterlagen in eine feste Schublade legen), das markiert: „Jetzt lege ich den Pflege-Organisations-Hut ab.“',
          ],
          exerciseTakeaway: 'Rituale helfen dem Gehirn, aus der Kümmerer-Rolle wieder in das eigene Ich zu wechseln.',
          exerciseQuestion: 'Wie trennst du diese Woche Pflegeorganisation und persönliche Zeit klarer?',
          exerciseOptions: [
            {
              id: 'w5_u1_s2_opt1',
              label: 'Pflegeunterlagen und Anträge nach Gebrauch sofort außer Sichtweite legen',
              description: 'Der Wohnzimmertisch bleibt kein dauerhaftes Pflegebüro.',
              therapeuticFeedback: 'Optische Ruhe im Raum senkt sofort die permanente gedankliche Beschäftigung mit Pflege.',
            },
            {
              id: 'w5_u1_s2_opt2',
              label: 'Bei Besuchen 10 Minuten bewusst nicht über Symptome oder Ärzte sprechen',
              description: 'Kurzes Fenster für menschliche Nähe wie früher.',
              therapeuticFeedback: 'Schenkt beiden Seiten wertvolle Momente der ursprünglichen Beziehung.',
            },
            {
              id: 'w5_u1_s2_opt3',
              label: 'Körperpflege-Aufgaben schrittweise an einen Pflegedienst abgeben, um wieder mehr Kind/Partner zu sein',
              description: 'Rollenentlastung durch Sachleistungen.',
              therapeuticFeedback: 'Viele Familien berichten, dass die Beziehung deutlich wärmer wird, wenn Profis die intime Körperpflege übernehmen.',
            },
          ],
          reflectionTitle: 'Würde auf beiden Seiten wahren',
          reflectionLead: 'Du darfst trauern, dass die Beziehung sich verändert hat – und gleichzeitig stolz auf deine Begleitung sein.',
          reflectionParagraphs: [
            'Indem du die Autonomie deines Angehörigen dort achtest, wo er noch selbst entscheiden kann, entlastest du auch dich selbst.',
          ],
          reflectionTakeaway: 'So viel Selbstbestimmung wie möglich, so viel Hilfe wie nötig.',
          reflectionQuestion: 'Welchen Gedanken nimmst du aus Woche 5 mit?',
          reflectionOptions: [
            {
              id: 'w5_u1_s3_opt1',
              label: 'Abwehr meines Angehörigen richtet sich gegen die Krankheit, nicht gegen mich.',
              description: 'Emotionale Entpersönlichung von Konflikten.',
              therapeuticFeedback: 'Dieser Perspektivwechsel schützt dein Herz in schwierigen Momenten.',
            },
            {
              id: 'w5_u1_s3_opt2',
              label: 'Ich bin mehr als nur Pflegeperson – mein eigenes Leben behält seinen Platz.',
              description: 'Identitätsschutz.',
              therapeuticFeedback: 'Ein unverzichtbarer Schutzfaktor gegen Burnout.',
            },
            {
              id: 'w5_u1_s3_opt3',
              label: 'Ich räume Pflegeakten nach erledigter Arbeit bewusst aus dem Blickfeld.',
              description: 'Räumliche Rollentrennung.',
              therapeuticFeedback: 'Einfach umsetzbar und sofort wirksam.',
            },
          ],
        }),
      },
      {
        id: 'w5_u2_identitaet_bewahren',
        weekNumber: 5,
        unitNumber: 2,
        category: 'reflection_check',
        categoryLabel: 'Reflexions-Check · 5 Min.',
        durationMinutes: 5,
        title: 'Deine pflegefreie Lebensinsel aktiv halten',
        subtitle: 'Warum ein einziger pflegefreier Lebensbereich deine psychische Stabilität verankert.',
        clinicalGoal: 'Aufrechterhaltung positiver Verstärker außerhalb des Pflegekontexts.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Die Gefahr der Lebensbereich-Verengung',
          psychoLead: 'Wenn Hobbys, Freundschaften und eigene Interessen komplett wegfallen, hängt deine gesamte Stimmung nur noch davon ab, wie der Pflegetag lief.',
          psychoParagraphs: [
            'In der Depressionsforschung wissen wir: Je mehr verschiedene Säulen ein Mensch hat (Freunde, Natur, Beruf, Kultur, Bewegung), desto besser federt er Krisen in einem einzelnen Bereich ab.',
          ],
          psychoTakeaway: 'Mindestens ein kleiner Lebensbereich sollte zu 100 % pflegefrei bleiben.',
          psychoQuestion: 'Welcher eigene Lebensbereich ist bei dir zuletzt am stärksten zu kurz gekommen?',
          psychoOptions: [
            {
              id: 'w5_u2_s1_opt1',
              label: 'Unbeschwerter Kontakt zu Freunden oder Bekannten',
              description: 'Sozialer Rückzug aus Zeitmangel oder Erschöpfung.',
              therapeuticFeedback: 'Schon ein 15-minütiges Telefonat oder ein kurzer Kaffee wirkt sozialer Isolation entgegen.',
            },
            {
              id: 'w5_u2_s1_opt2',
              label: 'Eigene Bewegung, Sport oder Spaziergänge',
              description: 'Körperlicher Ausgleich fehlt.',
              therapeuticFeedback: 'Schon 15 Minuten zügiges Gehen bauen Stresshormone messbar ab.',
            },
            {
              id: 'w5_u2_s1_opt3',
              label: 'Lesen, Musik, Garten oder kreative Ruhezeiten',
              description: 'Geistige Erholung ohne Funktionsdruck.',
              therapeuticFeedback: 'Tätigkeiten, in die man kurz eintauchen kann, wirken wie Urlaub für das Gehirn.',
            },
          ],
          exerciseTitle: 'Einen kleinen Teil deiner Identität reaktivieren',
          exerciseLead: 'Wähle eine Mini-Version dessen, was dir früher Freude gemacht hat.',
          exerciseParagraphs: [
            'Wenn ein ganzer Vereinsabend oder Tagesausflug aktuell nicht geht, skaliere es auf 20 Minuten herunter – aber gib es nicht ganz auf.',
          ],
          exerciseTakeaway: '20 Minuten eigene Lebensfreude sind besser als null Minuten.',
          exerciseQuestion: 'Was reaktivierst du in dieser Woche im kleinen Maßstab?',
          exerciseOptions: [
            {
              id: 'w5_u2_s2_opt1',
              label: 'Einen vertrauten Menschen anrufen und über andere Themen als Pflege sprechen',
              description: 'Soziale Verbindung pflegen.',
              therapeuticFeedback: 'Bitte dein Gegenüber ruhig aktiv: „Erzähl mir heute mal aus deinem Alltag, das tut mir gut.“',
            },
            {
              id: 'w5_u2_s2_opt2',
              label: '20 Minuten Bewegung oder Garten/Natur nur für mich',
              description: 'Körperlicher Tapetenwechsel.',
              therapeuticFeedback: 'Stärkt Kreislauf und Stimmung gleichermaßen.',
            },
            {
              id: 'w5_u2_s2_opt3',
              label: 'Abends 15 Minuten ein Buch lesen oder Lieblingsmusik hören',
              description: 'Geistige Insel im Alltag.',
              therapeuticFeedback: 'Ein wunderbarer Puffer vor dem Einschlafen.',
            },
          ],
          reflectionTitle: 'Abschluss von Woche 5',
          reflectionLead: 'Du schützt deine Rolle als Mensch mit eigenen Bedürfnissen.',
          reflectionParagraphs: [
            'Je besser du deine eigene Identität bewahrst, desto herzlicher und stabiler kannst du für deinen Angehörigen da sein.',
          ],
          reflectionTakeaway: 'Gute Pflege braucht ein gesundes eigenes Leben daneben.',
          reflectionQuestion: 'Steht dein 20-Minuten-Termin mit dir selbst für diese Woche fest?',
          reflectionOptions: [
            {
              id: 'w5_u2_s3_opt1',
              label: 'Ja, ich habe mir einen konkreten Tag und Zeitpunkt vorgenommen.',
              description: 'Verbindliche Planung.',
              therapeuticFeedback: 'Behandle diesen Termin so verbindlich wie einen Arzttermin.',
            },
            {
              id: 'w5_u2_s3_opt2',
              label: 'Ich starte heute Abend direkt mit 15 Minuten pflegefreier Zeit.',
              description: 'Sofortiger Einstieg.',
              therapeuticFeedback: 'Perfekt – direkter Transfer in den Alltag.',
            },
            {
              id: 'w5_u2_s3_opt3',
              label: 'Ich verbinde es morgen mit einem kurzen Gang nach draußen.',
              description: 'Gekoppelt an einen Alltagsweg.',
              therapeuticFeedback: 'Sehr pragmatisch und leicht umsetzbar.',
            },
          ],
        }),
      },
      {
        id: 'w5_u3_werte_kompass',
        weekNumber: 5,
        unitNumber: 3,
        category: 'cognitive_exercise',
        categoryLabel: 'Alltags-Transfer · 5 Min.',
        durationMinutes: 5,
        title: 'Eigene Lebenswerte trotz Pflegealltag lebendig halten',
        subtitle: 'Wie du deine persönlichen Werte (Würde, Humor, Selbstfürsorge) im Alltag schützt.',
        clinicalGoal: 'Wertebasierte Verhaltensaktivierung (ACT) zum Schutz vor Sinnverlust.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Pflege aus Werten statt aus bloßem Zwang gestalten',
          psychoLead: 'Wenn wir das Gefühl haben, nur noch fremdbestimmt zu reagieren, entsteht innere Leere.',
          psychoParagraphs: [
            'In der Akzeptanz- und Commitment-Therapie (ACT) fragen wir: Welche beiden persönlichen Werte sind dir im Leben besonders wichtig – für deinen Angehörigen, aber genauso für dich selbst?',
          ],
          psychoTakeaway: 'Deine Werte gelten auch für den Umgang mit dir selbst: Fürsorge schließt dich mit ein.',
          psychoQuestion: 'Welcher persönliche Wert gibt dir in dieser Lebensphase am meisten Halt?',
          psychoOptions: [
            {
              id: 'w5_u3_s1_opt1',
              label: 'Verlässlichkeit & Würde – mit Ruhe und Respekt begleiten, ohne mich selbst aufzugeben',
              description: 'Würdevolle Balance.',
              therapeuticFeedback: 'Würde gilt immer für beide Menschen im Raum.',
            },
            {
              id: 'w5_u3_s1_opt2',
              label: 'Humor & Leichtigkeit – auch in schwierigen Zeiten kleine warme Momente bewahren',
              description: 'Emotionale Entlastung im Alltag.',
              therapeuticFeedback: 'Ein gemeinsames Lächeln löst Anspannung oft in Sekunden.',
            },
            {
              id: 'w5_u3_s1_opt3',
              label: 'Selbstachtung & Gesundheit – meine eigene Lebenskraft aktiv schützen',
              description: 'Gesundheit als Grundwert.',
              therapeuticFeedback: 'Ein starker, unverzichtbarer Anker für lange Pflegewege.',
            },
          ],
          exerciseTitle: 'Reflexions- & Schreibübung: Dein Werte-Anker für diese Woche',
          exerciseLead: 'Überlege, wie sich dein wichtigster Wert heute in einer kleinen Handlung für dich selbst zeigt.',
          exerciseParagraphs: [
            'Notiere einen konkreten Moment, in dem du heute gut und respektvoll für dich selbst sorgst.',
          ],
          exerciseTakeaway: 'Selbstachtung zeigt sich im konkreten Kalender, nicht nur in guten Vorsätzen.',
          exerciseQuestion: 'Wie lebst du deinen Wert der Selbstachtung heute konkret?',
          exerciseOptions: [
            {
              id: 'w5_u3_s2_opt1',
              label: 'Ich esse meine Mahlzeiten heute in Ruhe im Sitzen statt im Stehen zwischendurch.',
              description: 'Basis-Selbstachtung im Alltag.',
              therapeuticFeedback: 'Ein einfaches, starkes Signal an deinen Körper.',
            },
            {
              id: 'w5_u3_s2_opt2',
              label: 'Ich wahre heute meine 20-minütige pflegefreie Zeit ohne Kompromisse.',
              description: 'Schutz der eigenen Identität.',
              therapeuticFeedback: 'Hält deine persönliche Lebensinsel lebendig.',
            },
            {
              id: 'w5_u3_s2_opt3',
              label: 'Ich spreche heute wertschätzend über das, was ich täglich leiste.',
              description: 'Innere Haltung korrigieren.',
              therapeuticFeedback: 'Stärkt deinen Selbstwert unabhängig von äußerem Lob.',
            },
          ],
          reflectionTitle: 'Alltags-Transfer: Woche 5 abschließen',
          reflectionLead: 'Deine eigene Identität und deine Werte haben ihren festen Platz neben der Pflege.',
          reflectionParagraphs: [
            'Nimm dieses Bewusstsein mit in die nächste Woche, in der wir dein Unterstützungsnetz ausbauen.',
          ],
          reflectionTakeaway: 'Du bist ein vollständiger Mensch mit eigenen Rechten, Werten und Freiräumen.',
          reflectionQuestion: 'Welchen Transfer-Schritt nimmst du aus Woche 5 mit?',
          reflectionOptions: [
            {
              id: 'w5_u3_s3_opt1',
              label: 'Ich trenne Pflege-Organisation und persönliche Zeit räumlich und zeitlich.',
              description: 'Klare Rollengrenze.',
              therapeuticFeedback: 'Woche 5 erfolgreich abgeschlossen!',
            },
            {
              id: 'w5_u3_s3_opt2',
              label: 'Ich pflege jede Woche mindestens einen zu 100 % pflegefreien Kontakt oder Bereich.',
              description: 'Identitäts-Insel sichern.',
              therapeuticFeedback: 'Dein Schutzschild gegen emotionale Verengung.',
            },
            {
              id: 'w5_u3_s3_opt3',
              label: 'Ich begegne mir selbst mit derselben Würde wie meinem Angehörigen.',
              description: 'Werte-Balance.',
              therapeuticFeedback: 'Ein tragfähiges Fundament für deinen Alltag.',
            },
          ],
        }),
      },
    ],
  },
  {
    weekNumber: 6,
    title: 'Hilfe annehmen & Aufgaben im Familiensystem teilen',
    subtitle: 'Warum „Ich mach das schnell selbst“ in die Erschöpfung führt und wie du konkret um Entlastung bittest.',
    clinicalFocus: 'Überwindung von Delegationsbarrieren & Aufbau eines tragfähigen Helfernetzes',
    summary:
      'Viele Hauptpflegepersonen tragen 95 % der Last allein, weil Bitten um Hilfe kompliziert erscheint oder abgelehnt werden könnte. Woche 6 zeigt dir, wie du Aufgaben konkret und erfolgreich aufteilst.',
    lessons: [
      {
        id: 'w6_u1_hilfe_annehmen',
        weekNumber: 6,
        unitNumber: 1,
        category: 'cognitive_exercise',
        categoryLabel: 'Kognitive Übung · 5 Min.',
        durationMinutes: 5,
        title: 'Innere Hürden beim Hilfe-Annehmen abbauen',
        subtitle: 'Vom Einzelkämpfer zum Koordinator eines Unterstützungs-Teams.',
        clinicalGoal: 'Identifikation und Abbau kognitiver Blockaden gegen externe und familiäre Hilfe.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Warum wir Hilfe oft ablehnen, obwohl wir am Limit sind',
          psychoLead: 'Typische Gedanken wie „Bis ich das erklärt habe, hab ich es selbst gemacht“ halten dich in der Alleinverantwortung gefangen.',
          psychoParagraphs: [
            'Kurzfristig dauert das Einweisen einer anderen Person oder eines Entlastungsdienstes tatsächlich etwas länger. Mittelfristig ist es jedoch der einzige Weg aus der totalen Erschöpfung.',
            'Auch der Gedanke „Bei Fremden fühlt sich mein Angehöriger nicht wohl“ darf hinterfragt werden: Gewöhnung an eine zweite Bezugsperson schafft lebenswichtige Sicherheit, falls du einmal krank wirst.',
          ],
          psychoTakeaway: 'Eine zweite helfende Hand aufzubauen ist auch für den Pflegebedürftigen ein Sicherheitsnetz.',
          psychoQuestion: 'Welcher Gedanke hält dich bisher am meisten davon ab, Aufgaben abzugeben?',
          psychoOptions: [
            {
              id: 'w6_u1_s1_opt1',
              label: '„Niemand kennt die Gewohnheiten so genau wie ich.“',
              description: 'Sorge vor Qualitätsverlust.',
              therapeuticFeedback: 'Andere machen es vielleicht etwas anders als du – aber 80 % gut erledigt durch andere ist besser als 100 % bis zu deinem Zusammenbruch.',
            },
            {
              id: 'w6_u1_s1_opt2',
              label: '„Ich möchte niemandem zur Last fallen oder betteln.“',
              description: 'Scheu vor dem Bitten.',
              therapeuticFeedback: 'Viele Menschen im Umfeld würden gern helfen, wissen aber nicht wie. Zudem stehen dir gesetzliche Budgets (z. B. 131 € Entlastungsbetrag) rechtlich zu.',
            },
            {
              id: 'w6_u1_s1_opt3',
              label: '„Mein Angehöriger lehnt andere Personen erst einmal ab.“',
              description: 'Angst vor Protest zu Beginn.',
              therapeuticFeedback: 'Starte mit kleinen, unpersönlichen Aufgaben (Einkauf, Apotheke, Begleitung bei deinem Beisein) – Gewöhnung braucht 2–3 ruhige Termine.',
            },
          ],
          exerciseTitle: 'Konkret statt vage bitten',
          exerciseLead: 'Auf die Frage „Kann mal jemand helfen?“ meldet sich fast niemand. Auf eine konkrete 1-Stunden-Bitte fast immer.',
          exerciseParagraphs: [
            'Formuliere Bitten immer mit klarer Aufgabe und festem Zeitrahmen: „Kannst du am Mittwoch von 15 bis 16:30 Uhr bei Mutter zum Kaffeetrinken bleiben, während ich meinen Arzttermin wahrnehme?“',
          ],
          exerciseTakeaway: 'Konkrete, zeitlich begrenzte Bitten machen es anderen leicht, „Ja“ zu sagen.',
          exerciseQuestion: 'Welche konkrete Einzelaufgabe könntest du in den nächsten 14 Tagen abgeben?',
          exerciseOptions: [
            {
              id: 'w6_u1_s2_opt1',
              label: 'Einkäufe, Apothekengänge oder Rezeptabholungen',
              description: 'Leicht delegierbare Wege außerhalb der Wohnung.',
              therapeuticFeedback: 'Spart dir sofort Wegezeit und erfordert keine pflegerische Einarbeitung.',
            },
            {
              id: 'w6_u1_s2_opt2',
              label: '1–2 Stunden Gesellschaft / Vorlesen / Kaffeetrinken durch Verwandte oder Alltagsbegleiter',
              description: 'Verschafft dir ein sicheres Zeitfenster außer Haus.',
              therapeuticFeedback: 'Perfekt kombinierbar mit dem monatlichen 131-€-Entlastungsbetrag.',
            },
            {
              id: 'w6_u1_s2_opt3',
              label: 'Schwere Haushaltsarbeiten oder Unterstützung bei der Morgentoilette',
              description: 'Körperliche Entlastung.',
              therapeuticFeedback: 'Schont deinen Rücken und deine körperliche Substanz.',
            },
          ],
          reflectionTitle: 'Halbzeit-Bilanz nach 6 Wochen',
          reflectionLead: 'Du hast die Hälfte des 12-Wochen-KVT-Programms erreicht.',
          reflectionParagraphs: [
            'Hilfe zu koordinieren statt alles allein zu schultern ist kein Zeichen von Schwäche, sondern von kluger Führung in einer anspruchsvollen Lebenslage.',
          ],
          reflectionTakeaway: 'Gute Pflege ist Teamarbeit – du musst kein Ein-Personen-Krankenhaus sein.',
          reflectionQuestion: 'Was ist dein nächster kleiner Schritt zur Entlastung?',
          reflectionOptions: [
            {
              id: 'w6_u1_s3_opt1',
              label: 'Ich spreche diese Woche eine Person mit einer konkreten 1-Stunden-Bitte an.',
              description: 'Familiäre oder nachbarschaftliche Entlastung.',
              therapeuticFeedback: 'Klar, machbar und sofort entlastend.',
            },
            {
              id: 'w6_u1_s3_opt2',
              label: 'Ich prüfe im Tab „Leistungen“, welches Kassenbudget uns im Alltag entlasten kann.',
              description: 'Formelle Entlastungsbudgets nutzen.',
              therapeuticFeedback: 'Nutze die Ansprüche, für die jahrelang in die Pflegekasse eingezahlt wurde.',
            },
            {
              id: 'w6_u1_s3_opt3',
              label: 'Ich lasse 80 %-Lösungen anderer zu, ohne sofort nachzukorrigieren.',
              description: 'Perfektionismus beim Delegieren loslassen.',
              therapeuticFeedback: 'Ein riesiger Gewinn für deine innere Gelassenheit.',
            },
          ],
        }),
      },
      {
        id: 'w6_u2_familiengespraech',
        weekNumber: 6,
        unitNumber: 2,
        category: 'reflection_check',
        categoryLabel: 'Reflexions-Check · 5 Min.',
        durationMinutes: 5,
        title: 'Konfliktfrei kommunizieren im Familiensystem',
        subtitle: 'Ich-Botschaften statt Vorwürfe, wenn Geschwister oder Verwandte sich zurückhalten.',
        clinicalGoal: 'Sachliche Bedarfs-Kommunikation ohne eskalierende Schuldzuweisungen.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Warum Vorwürfe zu Rückzug führen',
          psychoLead: 'Sätze wie „Ihr kümmert euch ja nie!“ lösen beim Gegenüber sofort Rechtfertigung und Abwehr aus.',
          psychoParagraphs: [
            'Viel wirksamer in der KVT-Kommunikation ist die sachliche Darstellung der eigenen Grenze, kombiniert mit einem konkreten Vorschlag.',
          ],
          psychoTakeaway: 'Sprich über deine reale Belastungsgrenze und benenne ein konkretes Aufgabenpaket.',
          psychoQuestion: 'Welche Situation im familiären Umfeld kostet dich aktuell am meisten Nerven?',
          psychoOptions: [
            {
              id: 'w6_u2_s1_opt1',
              label: 'Verwandte unterschätzen den täglichen Pflegeaufwand komplett',
              description: 'Weil bei kurzen Besuchen alles ruhig wirkt.',
              therapeuticFeedback: 'Ein Blick in dein 10–14-Tage-Pflegetagebuch macht den realen Aufwand schwarz auf weiß sichtbar.',
            },
            {
              id: 'w6_u2_s1_opt2',
              label: 'Ich scheue mich, überhaupt ein Gespräch über Aufgabenverteilung anzufangen',
              description: 'Vermeidung aus Harmoniebedürfnis.',
              therapeuticFeedback: 'Je früher und sachlicher du sprichst, desto ruhiger verläuft die Abstimmung.',
            },
            {
              id: 'w6_u2_s1_opt3',
              label: 'Ich habe kaum Angehörige vor Ort und muss vor allem auf Dienste bauen',
              description: 'Alleinstehende Hauptpflegeperson.',
              therapeuticFeedback: 'Dann sind ambulante Entlastungsangebote, Nachbarschaftshilfe und Verhinderungspflege deine wichtigsten Säulen.',
            },
          ],
          exerciseTitle: 'Der 3-Satz-Bauplan für Entlastungsgespräche',
          exerciseLead: '1. Ist-Stand benennen · 2. Eigene Grenze klarstellen · 3. Konkrete Aufgabe anbieten.',
          exerciseParagraphs: [
            'Beispiel: „Der Hilfebedarf ist in den letzten Monaten deutlich gestiegen (1). Ich merke, dass ich an meine gesundheitliche Grenze komme (2). Mir würde es sehr helfen, wenn du jeden zweiten Samstag den Wocheneinkauf und 2 Stunden Besuch übernimmst (3).“',
          ],
          exerciseTakeaway: 'Klarheit über deine Grenze schafft Verbindlichkeit im Umfeld.',
          exerciseQuestion: 'Welches Hilfsmittel aus der App kann dich beim Gespräch unterstützen?',
          exerciseOptions: [
            {
              id: 'w6_u2_s2_opt1',
              label: 'Das Pflegetagebuch als objektive Übersicht des Wochenaufwands zeigen',
              description: 'Fakten statt emotionaler Debatten.',
              therapeuticFeedback: 'Zahlen und Zeiten im Tagebuch überzeugen oft sofort.',
            },
            {
              id: 'w6_u2_s2_opt2',
              label: 'Eine feste, wiederkehrende Einzelaufgabe vorschlagen',
              description: 'Planbarkeit für beide Seiten.',
              therapeuticFeedback: 'Feste Routinen (z. B. jeden Dienstag) funktionieren besser als spontane Zurufe.',
            },
            {
              id: 'w6_u2_s2_opt3',
              label: 'Gemeinsam einen anerkannten Alltagsbegleiter über das Kassenbudget organisieren',
              description: 'Wenn Verwandte weiter weg wohnen.',
              therapeuticFeedback: 'Auch aus der Ferne können Angehörige Telefonate, Anträge oder Recherchen übernehmen!',
            },
          ],
          reflectionTitle: 'Abschluss von Woche 6',
          reflectionLead: 'Du hast gelernt, Hilfe als professionelle Ressource zu betrachten.',
          reflectionParagraphs: [
            'Jede abgegebene Stunde ist eine Stunde, in der dein Körper und deine Psyche regenerieren können.',
          ],
          reflectionTakeaway: 'Hilfe anzunehmen ist ein Zeichen von Weitsicht.',
          reflectionQuestion: 'Mit welchem Gefühl schließt du Woche 6 ab?',
          reflectionOptions: [
            {
              id: 'w6_u2_s3_opt1',
              label: 'Entschlossen, nicht mehr alles stillschweigend allein zu tragen',
              description: 'Klares neues Selbstverständnis.',
              therapeuticFeedback: 'Ein wichtiger Wendepunkt für deine langfristige Entlastung.',
            },
            {
              id: 'w6_u2_s3_opt2',
              label: 'Froh über den konkreten 3-Satz-Bauplan für Gespräche',
              description: 'Handwerkszeug für klare Bitten.',
              therapeuticFeedback: 'Konkrete Sprache öffnet Türen.',
            },
            {
              id: 'w6_u2_s3_opt3',
              label: 'Bereit, formelle Entlastungsleistungen stärker einzubinden',
              description: 'Kassenleistungen aktiv nutzen.',
              therapeuticFeedback: 'Dafür sind die Leistungen der Pflegeversicherung geschaffen worden.',
            },
          ],
        }),
      },
      {
        id: 'w6_u3_entlastungsnetz_bauen',
        weekNumber: 6,
        unitNumber: 3,
        category: 'cognitive_exercise',
        categoryLabel: 'Alltags-Transfer · 5 Min.',
        durationMinutes: 5,
        title: 'Dein 3-Kreise-Helfernetz (Familie, Nachbarschaft, Profis)',
        subtitle: 'Wie du Entlastung auf mehrere Schultern verteilst, selbst wenn die Familie klein ist.',
        clinicalGoal: 'Systematischer Aufbau redundanter Unterstützungsstrukturen zur Ausfallsicherheit.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Warum ein einziges Standbein in der Pflege riskant ist',
          psychoLead: 'Was passiert morgen, wenn du selbst wegen einer Grippe oder eines Hexenschusses für fünf Tage ausfällst?',
          psychoParagraphs: [
            'Ein stabiles Pflegenetz nutzt drei Kreise: 1. Familie/Freunde (Besuche, Telefonate, Besorgungen), 2. Anerkannte Alltagsbegleiter/Nachbarschaftshilfe über den 131-€-Entlastungsbetrag, 3. Pflegedienst, Tagespflege oder Verhinderungspflege.',
          ],
          psychoTakeaway: 'Frühzeitig einen zweiten Helfer einzugewöhnen, nimmt dir die Angst vor dem eigenen Krankwerden.',
          psychoQuestion: 'Welcher der drei Helfer-Kreise hat bei dir aktuell das größte ungenutzte Potenzial?',
          psychoOptions: [
            {
              id: 'w6_u3_s1_opt1',
              label: 'Kreis 2: Den monatlichen 131-€-Entlastungsbetrag (§ 45b SGB XI) für Alltagsbegleitung nutzen',
              description: 'Gesetzliches Budget verfällt sonst oft ungenutzt.',
              therapeuticFeedback: 'Dieses Budget steht ab Pflegegrad 1 jedem zu und schenkt dir regelmäßig freie Stunden.',
            },
            {
              id: 'w6_u3_s1_opt2',
              label: 'Kreis 3: Verhinderungspflege / Tagespflege / bis zu 40 % Umwandlungsanspruch prüfen',
              description: 'Professionelle Entlastungssäulen.',
              therapeuticFeedback: 'Im Tab „Leistungen“ kannst du diese Budgets direkt für euren Fall durchrechnen.',
            },
            {
              id: 'w6_u3_s1_opt3',
              label: 'Kreis 1: Verwandte oder Nachbarn für klar umrissene Besorgungen einbinden',
              description: 'Praktische Alltagshilfe im Nahfeld.',
              therapeuticFeedback: 'Konkrete Wochenaufgaben entlasten deinen Terminkalender sofort.',
            },
          ],
          exerciseTitle: 'Reflexions- & Schreibübung: Deine nächste konkrete Delegation',
          exerciseLead: 'Halte schriftlich fest, welche eine Aufgabe du in diesem Monat an Kreis 1, 2 oder 3 übergibst.',
          exerciseParagraphs: [
            'Benenne die Aufgabe und den ersten kleinen Schritt (z. B. „Pflegestützpunkt / Dienst wegen 2 Stunden Alltagsbegleitung anrufen“).',
          ],
          exerciseTakeaway: 'Ein starkes Netz entsteht Schritt für Schritt durch eine erste abgegebene Aufgabe.',
          exerciseQuestion: 'Welchen konkreten Schritt zur Netz-Erweiterung gehst du an?',
          exerciseOptions: [
            {
              id: 'w6_u3_s2_opt1',
              label: 'Ich prüfe im Tab „Leistungen“ unsere ungenutzten Entlastungsbudgets.',
              description: 'Finanzielle Spielräume der Pflegekasse nutzen.',
              therapeuticFeedback: 'Verbindet deine mentale Selbstfürsorge optimal mit den SGB-XI-Leistungen.',
            },
            {
              id: 'w6_u3_s2_opt2',
              label: 'Ich spreche diese Woche eine Person mit einer konkreten 1-Stunden-Bitte an.',
              description: 'Direkte Delegation im Umfeld.',
              therapeuticFeedback: 'Klar umrissene Bitten werden überraschend oft gern erfüllt.',
            },
            {
              id: 'w6_u3_s2_opt3',
              label: 'Ich hinterlege eine Vertretungsperson in meinem Notfallplan für den Fall eigener Krankheit.',
              description: 'Ausfallsicherheit schaffen.',
              therapeuticFeedback: 'Beruhigt dein Sicherheitsgefühl im Alltag enorm.',
            },
          ],
          reflectionTitle: 'Alltags-Transfer: Vom Einzelkämpfer zum Team-Koordinator',
          reflectionLead: 'Du musst nicht alles mit den eigenen Händen tun, um ein guter Kümmerer zu sein.',
          reflectionParagraphs: [
            'Gute Pflegekoordination ist genauso wertvoll wie die praktische Pflege selbst.',
          ],
          reflectionTakeaway: 'Wer Hilfe klug koordiniert, schützt das gesamte Versorgungssystem.',
          reflectionQuestion: 'Wie schließt du die Halbzeit (Woche 6 von 12) ab?',
          reflectionOptions: [
            {
              id: 'w6_u3_s3_opt1',
              label: 'Ich gebe in den nächsten 7 Tagen bewusst mindestens eine Aufgabe ab.',
              description: 'Konkreter Entlastungsschritt.',
              therapeuticFeedback: 'Herzlichen Glückwunsch zur Halbzeit deines 12-Wochen-Programms!',
            },
            {
              id: 'w6_u3_s3_opt2',
              label: 'Ich nutze den 3-Satz-Bauplan für mein nächstes Familiengespräch.',
              description: 'Klare Kommunikation.',
              therapeuticFeedback: 'Sachlich, fair und wirksam.',
            },
            {
              id: 'w6_u3_s3_opt3',
              label: 'Ich lasse mir von offiziellen Stellen (Pflegeberatung / Dienste) helfen.',
              description: 'Professionelle Säule stärken.',
              therapeuticFeedback: 'Ein wichtiger Baustein für dauerhafte Stabilität.',
            },
          ],
        }),
      },
    ],
  },
  {
    weekNumber: 7,
    title: 'Umgang mit Demenz, Vorwürfen & Wesensveränderungen',
    subtitle: 'Innere Distanz bewahren, wenn der gepflegte Mensch vergesslich, misstrauisch oder ungerecht wird.',
    clinicalFocus: 'Emotionsregulation, Validation & Schutz vor sekundärer Kränkung bei kognitiven Abbauprozessen',
    summary:
      'Ständige Wiederholungen, Misstrauen oder ungerechte Vorwürfe treffen pflegende Angehörige oft mitten ins Herz. In Woche 7 lernst du, Krankheitssymptome emotional von deiner Person zu trennen.',
    lessons: [
      {
        id: 'w7_u1_demenz_vorwuerfe',
        weekNumber: 7,
        unitNumber: 1,
        category: 'psychoeducation',
        categoryLabel: 'Psychoedukation · 5 Min.',
        durationMinutes: 5,
        title: 'Es spricht die Krankheit – nicht die Person',
        subtitle: 'Wie du dich vor Verletzungen schützt, wenn Dank ausbleibt oder Vorwürfe kommen.',
        clinicalGoal: 'Kognitive De-Personalisierung herausfordernder Verhaltensweisen.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Warum Vorwürfe gerade die Hauptpflegeperson treffen',
          psychoLead: 'Oft sind Pflegebedürftige beim kurzen Besuch von Bekannten charmant – und lassen ihren Frust genau bei der Person ab, die täglich für sie sorgt.',
          psychoParagraphs: [
            'Psychologisch hat das einen paradoxen Grund: Bei dir fühlt sich die Person sicher genug, um ihre Verzweiflung, Angst oder Überforderung ungefiltert herauszulassen.',
            'Bei beginnender Demenz oder chronischen Schmerzen sucht das überforderte Gehirn zudem nach einfachen Erklärungen im Außen („Du hast meine Sachen versteckt!“, „Nie hat jemand Zeit für mich!“).',
          ],
          psychoTakeaway: 'Vorwürfe sind oft der unbeholfene Ausdruck von Angst, Schmerz oder Kontrollverlust.',
          psychoQuestion: 'Welches Verhalten kostet dich im Kontakt aktuell die meiste emotionale Kraft?',
          psychoOptions: [
            {
              id: 'w7_u1_s1_opt1',
              label: 'Ständiges Wiederholen derselben Fragen oder Sorgen',
              description: 'Geduldsprobe über viele Stunden.',
              therapeuticFeedback: 'Wiederholte Fragen suchen meist nicht nach Information, sondern nach emotionaler Beruhigung.',
            },
            {
              id: 'w7_u1_s1_opt2',
              label: 'Ungerechte Vorwürfe oder mangelnde Wertschätzung meiner Hilfe',
              description: 'Kränkung trotz täglichem Einsatz.',
              therapeuticFeedback: 'Schütze dich mit dem inneren Schutzschild: „Hier spricht gerade die Frustration über das Kranksein.“',
            },
            {
              id: 'w7_u1_s1_opt3',
              label: 'Ablehnung von notwendiger Hilfe (Waschen, Trinken, Medikamente)',
              description: 'Täglicher Aushandlungsstress.',
              therapeuticFeedback: 'Direktes Diskutieren verstärkt Abwehr oft – kurzes Vertagen um 15 Minuten wirkt meist Wunder.',
            },
          ],
          exerciseTitle: 'Beruhigen statt Belehren (Validation)',
          exerciseLead: 'Mit Logik gewinnt man keinen Streit gegen Angst oder Vergesslichkeit.',
          exerciseParagraphs: [
            'Wenn wir sagen „Das habe ich dir doch heute schon dreimal erklärt!“, fühlt sich der andere beschämt und wird noch unruhiger.',
            'Antworte stattdessen auf das Gefühl dahinter und lenke sanft um: „Ich sehe, dass dich der Termin beschäftigt. Es ist alles notiert und geregelt. Wollen wir erst einen Schluck trinken?“',
          ],
          exerciseTakeaway: 'Wer recht behalten will, verliert oft die Ruhe – wer das Gefühl beruhigt, spart Kraft.',
          exerciseQuestion: 'Welche Deeskalations-Reaktion hilft dir in angespannten Momenten am besten?',
          exerciseOptions: [
            {
              id: 'w7_u1_s2_opt1',
              label: 'Kurze Bestätigung der Sicherheit („Alles ist geregelt“) statt langer Diskussion',
              description: 'Spart Erklärungsenergie.',
              therapeuticFeedback: 'Kurze, ruhige Sätze geben dem überforderten Gehirn des Angehörigen Halt.',
            },
            {
              id: 'w7_u1_s2_opt2',
              label: 'Bei Abwehr 10 Minuten aus dem Zimmer gehen und später neu ansetzen',
              description: 'Unterbricht Machtkämpfe sofort.',
              therapeuticFeedback: 'Nach 10 Minuten hat sich die emotionale Welle meist von allein gelegt.',
            },
            {
              id: 'w7_u1_s2_opt3',
              label: 'Innerlich einen unsichtbaren Schutzmantel anziehen: „Das gilt nicht mir persönlich.“',
              description: 'Kognitive Distanzierung.',
              therapeuticFeedback: 'Lässt unfaire Worte an dir abperlen, bevor sie dich verletzen.',
            },
          ],
          reflectionTitle: 'Nachsicht mit der eigenen Geduldsgrenze',
          reflectionLead: 'Niemand ist 24 Stunden am Tag unendlich geduldig.',
          reflectionParagraphs: [
            'Wenn dir einmal der Kragen platzt: Verurteile dich nicht stundenlang dafür. Atme durch, verlasse kurz den Raum und kehre in Ruhe zurück.',
          ],
          reflectionTakeaway: 'Aus dem Raum zu gehen, wenn die Wut steigt, ist verantwortungsvoller Schutz für beide.',
          reflectionQuestion: 'Was ist deine wichtigste Notbremse, wenn deine Geduld erschöpft ist?',
          reflectionOptions: [
            {
              id: 'w7_u1_s3_opt1',
              label: 'Für 2 Minuten das Zimmer verlassen, durchatmen und kaltes Wasser über die Hände laufen lassen',
              description: 'Physische Unterbrechung der Stressspitze.',
              therapeuticFeedback: 'Die sicherste und wirksamste Methode zur Impulskontrolle.',
            },
            {
              id: 'w7_u1_s3_opt2',
              label: 'Debatten über Nebensächlichkeiten bewusst abbrechen',
              description: 'Kräfte für das wirklich Wichtige sparen.',
              therapeuticFeedback: 'Nicht jeder Irrtum des Pflegebedürftigen muss korrigiert werden.',
            },
            {
              id: 'w7_u1_s3_opt3',
              label: 'Den Vorfall sachlich im Pflegetagebuch für Modul 2/3 notieren statt ihn in mich hineinzufressen',
              description: 'Verwandelt Belastung in nützliche Dokumentation für den Pflegegrad.',
              therapeuticFeedback: 'Sehr konstruktiv: Im NBA Modul 2 und 3 zählen genau diese Beruhigungs- und Anleitungsaufwände!',
            },
          ],
        }),
      },
      {
        id: 'w7_u2_emotionaler_abstand',
        weekNumber: 7,
        unitNumber: 2,
        category: 'reflection_check',
        categoryLabel: 'Reflexions-Check · 5 Min.',
        durationMinutes: 5,
        title: 'Mitgefühl ohne Mitleiden',
        subtitle: 'Wie du für deinen Angehörigen da bist, ohne jede seiner Stimmungen komplett zu übernehmen.',
        clinicalGoal: 'Abgrenzung von Empathie (Mitgefühl) und emotionaler Ansteckung (Mitleiden).',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Der Unterschied zwischen Mitgefühl und Mitleiden',
          psychoLead: 'Wenn zwei Menschen im selben Boot untergehen, ist niemandem geholfen.',
          psychoParagraphs: [
            'In der Psychologie unterscheiden wir: „Mitleiden“ bedeutet, dass du selbst in dieselbe Verzweiflung fällst wie der Kranke. „Mitgefühl“ bedeutet, dass du seinen Schmerz warmherzig anerkennst, aber auf deinem eigenen festen Ufer stehen bleibst.',
          ],
          psychoTakeaway: 'Du hilfst deinem Angehörigen am meisten, wenn du auf festem Boden bleibst.',
          psychoQuestion: 'Merkst du manchmal, wie die Stimmung deines Angehörigen deinen ganzen Tag färbt?',
          psychoOptions: [
            {
              id: 'w7_u2_s1_opt1',
              label: 'Ja, wenn es ihm/ihr schlecht geht, fühle ich mich sofort selbst wie gelähmt',
              description: 'Hohe emotionale Ansteckung.',
              therapeuticFeedback: 'Ein Zeichen großer Verbundenheit – umso wichtiger ist das Bild des „festen Ufers“.',
            },
            {
              id: 'w7_u2_s1_opt2',
              label: 'Ich versuche krampfhaft, gute Laune für uns beide zu machen',
              description: 'Überverantwortung für die Stimmung.',
              therapeuticFeedback: 'Du musst traurige Gefühle deines Angehörigen nicht sofort „wegmachen“ – ruhiges Dasein genügt.',
            },
            {
              id: 'w7_u2_s1_opt3',
              label: 'Es gelingt mir zunehmend besser, bei mir zu bleiben',
              description: 'Wachsende innere Stabilität.',
              therapeuticFeedback: 'Sehr gut – diese innere Stabilität überträgt sich oft beruhigend auf den Raum.',
            },
          ],
          exerciseTitle: 'Das Bild vom sicheren Leuchtturm',
          exerciseLead: 'Ein Leuchtturm springt nicht in die stürmischen Wellen – er steht fest und gibt Orientierung.',
          exerciseParagraphs: [
            'Wenn dein Angehöriger heute traurig, ängstlich oder klagend ist, spüre bewusst deine Füße auf dem Boden und sage dir innerlich: „Ich sehe, wie schwer es für dich ist – und ich bleibe ruhig auf meinem eigenen Boden stehen.“',
          ],
          exerciseTakeaway: 'Körperliche Erdung (Füße am Boden spüren) verhindert emotionale Überschwemmung.',
          exerciseQuestion: 'Welches innere Bild hilft dir, emotional bei dir zu bleiben?',
          exerciseOptions: [
            {
              id: 'w7_u2_s2_opt1',
              label: 'Das feste Ufer bzw. der Leuchtturm: Warmherzig da sein, ohne mit unterzugehen',
              description: 'Stabile Präsenz.',
              therapeuticFeedback: 'Ein klassisches therapeutisches Ankerbild aus der Traumatherapie und KVT.',
            },
            {
              id: 'w7_u2_s2_opt2',
              label: 'Beide Füße fest auf dem Boden spüren und ruhig weiteratmen',
              description: 'Somatische Erdung im Gespräch.',
              therapeuticFeedback: 'Sofort anwendbar mitten in jedem schwierigen Gespräch.',
            },
            {
              id: 'w7_u2_s2_opt3',
              label: 'Mir erlauben, dass es mir gut gehen darf, auch wenn der andere krank ist',
              description: 'Überwindung von Überlebens-/Gesundheitsschuld.',
              therapeuticFeedback: 'Deine Lebensfreude nimmt dem Kranken nichts weg – im Gegenteil, sie bringt Kraft ins Haus.',
            },
          ],
          reflectionTitle: 'Abschluss von Woche 7',
          reflectionLead: 'Du hast wichtige Schutzmechanismen für herausfordernde Verhaltensweisen kennengelernt.',
          reflectionParagraphs: [
            'Mitgefühl mit dir selbst und gesunder innerer Abstand schützen dich davor, an der Krankheit deines Angehörigen mitzuerkranken.',
          ],
          reflectionTakeaway: 'Du darfst gesund, stabil und lebensfroh bleiben.',
          reflectionQuestion: 'Welchen Schutzsatz nimmst du aus Woche 7 mit?',
          reflectionOptions: [
            {
              id: 'w7_u2_s3_opt1',
              label: '„Ich beruhige das Gefühl, statt über Fakten zu streiten.“',
              description: 'Validation im Alltag.',
              therapeuticFeedback: 'Spart jeden Tag wertvolle Nervenkraft.',
            },
            {
              id: 'w7_u2_s3_opt2',
              label: '„Ich darf kurz den Raum verlassen, wenn meine Geduldsgrenze erreicht ist.“',
              description: 'Sichere Deeskalation.',
              therapeuticFeedback: 'Schützt dich und deinen Angehörigen zuverlässig.',
            },
            {
              id: 'w7_u2_s3_opt3',
              label: '„Ich bleibe auf meinem festen Ufer stehen.“',
              description: 'Mitgefühl ohne Selbstverlust.',
              therapeuticFeedback: 'Dein innerer Kompass für emotionale Balance.',
            },
          ],
        }),
      },
      {
        id: 'w7_u3_deeskalation_alltag',
        weekNumber: 7,
        unitNumber: 3,
        category: 'cognitive_exercise',
        categoryLabel: 'Alltags-Transfer · 5 Min.',
        durationMinutes: 5,
        title: 'Validieren statt Diskutieren in angespannten Momenten',
        subtitle: 'Wie du wiederkehrende Konflikte bei Pflegehandlungen in 60 Sekunden entschärfst.',
        clinicalGoal: 'Anwendung der 3-Stufen-Validation nach Naomi Feil im häuslichen Pflegealltag.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Warum Sachargumente bei Überforderung ins Leere laufen',
          psychoLead: 'Wenn ein Mensch mit Schmerzen oder Demenz „Nein!“ ruft, kämpft er um sein letztes Stück Selbstbestimmung.',
          psychoParagraphs: [
            'Jeder Gegenbeweis („Du musst aber jetzt deine Tabletten nehmen!“) erhöht den Adrenalinspiegel auf beiden Seiten.',
            'Sanfte Validation benennt zuerst das Gefühl („Es nervt dich, dass schon wieder Tablettenzeit ist, oder?“) und lässt dem anderen 2 Minuten Wahlfreiheit.',
          ],
          psychoTakeaway: 'Wer dem Pflegebedürftigen eine kleine Wahl lässt, gewinnt fast immer Kooperation.',
          psychoQuestion: 'Bei welcher Pflegehandlung entsteht bei euch am leichtesten Reibung?',
          psychoOptions: [
            {
              id: 'w7_u3_s1_opt1',
              label: 'Bei Körperpflege, Duschen oder Kleidungswechsel',
              description: 'Schambehaftete oder anstrengende Situationen.',
              therapeuticFeedback: 'Biete hier immer zwei kleine Optionen an: „Wollen wir erst das Gesicht waschen oder erst das Hemd wechseln?“',
            },
            {
              id: 'w7_u3_s1_opt2',
              label: 'Beim Trinken, Essen oder der Medikamenteneinnahme',
              description: 'Wiederkehrende tägliche Erinnerungen.',
              therapeuticFeedback: 'Verbinde die Einnahme mit einem angenehmen Ritual (Lieblingsgetränk, gemeinsamer Schluck).',
            },
            {
              id: 'w7_u3_s1_opt3',
              label: 'Bei Unruhe am späten Nachmittag („Sundowning“)',
              description: 'Drang nach Hause zu wollen oder Suchen.',
              therapeuticFeedback: 'Am späten Nachmittag hilft warmes Licht, Reizreduktion und ruhiges Bestätigen statt Widersprechen.',
            },
          ],
          exerciseTitle: 'Reflexions- & Schreibübung: Deine 2-Optionen-Frage',
          exerciseLead: 'Ersetze eine geschlossene Anweisung durch eine freundliche Entweder-Oder-Wahl.',
          exerciseParagraphs: [
            'Beispiel: Statt „Du musst jetzt trinken“ lieber „Möchtest du jetzt lieber Apfelschorle oder warmen Kräutertee?“',
          ],
          exerciseTakeaway: 'Kleine Wahlmöglichkeiten bewahren die Würde und senken den Widerstand.',
          exerciseQuestion: 'Welche Deeskalations-Strategie wählst du für diese Woche?',
          exerciseOptions: [
            {
              id: 'w7_u3_s2_opt1',
              label: 'Ich stelle freundliche Entweder-Oder-Fragen statt starrer Anweisungen.',
              description: 'Autonomie im Kleinen stärken.',
              therapeuticFeedback: 'Löst Widerstand in der Pflege Praxis überraschend schnell auf.',
            },
            {
              id: 'w7_u3_s2_opt2',
              label: 'Bei Ablehnung vertage ich die Handlung ruhig um 10 Minuten.',
              description: 'Druck aus der Situation nehmen.',
              therapeuticFeedback: 'Nach 10 Minuten ist der Konflikt oft komplett vergessen.',
            },
            {
              id: 'w7_u3_s2_opt3',
              label: 'Ich bestätige zuerst das Gefühl („Ich verstehe, dass du müde bist“).',
              description: 'Empathische Brücke bauen.',
              therapeuticFeedback: 'Senkt den Pulsschlag auf beiden Seiten sofort.',
            },
          ],
          reflectionTitle: 'Alltags-Transfer: Woche 7 abschließen',
          reflectionLead: 'Du schützt dein Herz vor Kränkungen und sparst Kraft in schwierigen Momenten.',
          reflectionParagraphs: [
            'Nimm diese ruhige Gelassenheit mit in deinen nächsten Pflegetag.',
          ],
          reflectionTakeaway: 'Nicht jeder Funke muss zum Feuer werden – du darfst ruhig ausatmen und vertagen.',
          reflectionQuestion: 'Welchen Transfer-Schritt setzt du ab heute um?',
          reflectionOptions: [
            {
              id: 'w7_u3_s3_opt1',
              label: 'Ich probiere heute die freundliche 2-Optionen-Frage aus.',
              description: 'Direkte Erprobung im Alltag.',
              therapeuticFeedback: 'Woche 7 ist damit erfolgreich abgeschlossen!',
            },
            {
              id: 'w7_u3_s3_opt2',
              label: 'Ich ziehe bei unfairen Worten innerlich meinen Schutzmantel an.',
              description: 'Kognitive Distanzierung.',
              therapeuticFeedback: 'Schützt deine seelische Stabilität nachhaltig.',
            },
            {
              id: 'w7_u3_s3_opt3',
              label: 'Ich verlasse für 2 Minuten den Raum, bevor ein Wortgefecht entsteht.',
              description: 'Sichere Unterbrechung.',
              therapeuticFeedback: 'Verantwortungsvolle Selbstregulation in Aktion.',
            },
          ],
        }),
      },
    ],
  },
  {
    weekNumber: 8,
    title: 'Körperliche Erschöpfung & stille Warnsignale ernst nehmen',
    subtitle: 'Warum der eigene Körper oft früher „Stopp“ sagt als der Kopf – und wie du einem Pflege-Burnout vorbeugst.',
    clinicalFocus: 'Psychosomatische Frühwarnzeichen, Selbstmonitoring & präventive Belastungssteuerung',
    summary:
      'Rückenschmerzen, Tinnitus, Schwindel, Infektanfälligkeit oder emotionale Taubheit sind oft die ersten Hilferufe eines überlasteten Körpers. Woche 8 schärft deine Wahrnehmung für deine persönlichen Frühwarnzeichen.',
    lessons: [
      {
        id: 'w8_u1_warnsignale',
        weekNumber: 8,
        unitNumber: 1,
        category: 'psychoeducation',
        categoryLabel: 'Psychoedukation · 5 Min.',
        durationMinutes: 5,
        title: 'Die 3 Stufen der Pflege-Erschöpfung erkennen',
        subtitle: 'Frühwarnzeichen wahrnehmen, bevor der Körper die Notbremse zieht.',
        clinicalGoal: 'Früherkennung psychosomatischer Überlastungssymptome und rechtzeitiges Gegensteuern.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Pflegende Angehörige gehen oft zuletzt zum Arzt',
          psychoLead: 'Studien zeigen: Wer jahrelang pflegt, organisiert jeden Facharzttermin für den Angehörigen – und verschiebt eigene Vorsorge- oder Schmerztermine immer wieder.',
          psychoParagraphs: [
            'Erschöpfung kündigt sich meist in drei Stufen an: 1. Daueranspannung & Schlafstörungen, 2. Körperliche Warnsignale (Rücken, Magen, Blutdruck, Infekte) und Reizbarkeit, 3. Innere Leere, Hoffnungslosigkeit und völlige Kraftlosigkeit.',
          ],
          psychoTakeaway: 'Dein Körper sendet Warnsignale nicht, um dich zu ärgern, sondern um dich vor dem Zusammenbruch zu schützen.',
          psychoQuestion: 'Welches körperliche oder seelische Warnsignal meldet sich bei dir zuerst, wenn es zu viel wird?',
          psychoOptions: [
            {
              id: 'w8_u1_s1_opt1',
              label: 'Rücken-, Nacken- oder Kopfschmerzen & muskuläre Verspannung',
              description: 'Der Bewegungsapparat trägt die Last.',
              therapeuticFeedback: 'Ein klares Signal, schweres Heben zu vermeiden, Hilfsmittel zu nutzen und Pausen einzulegen.',
            },
            {
              id: 'w8_u1_s1_opt2',
              label: 'Magen-Darm-Unruhe, Herzklopfen oder erhöhter Blutdruck',
              description: 'Vegetative Stressreaktion.',
              therapeuticFeedback: 'Dein vegetatives Nervensystem zeigt Überlastung an – bitte auch hausärztlich im Blick behalten.',
            },
            {
              id: 'w8_u1_s1_opt3',
              label: 'Emotionale Abstumpfung, Weinen oder das Gefühl, nur noch wie ein Roboter zu funktionieren',
              description: 'Seelische Erschöpfungswarnung.',
              therapeuticFeedback: 'Ein ernstes Signal für seelische Überlastung – nutze unbedingt den Belastungs-Check und nimm Entlastung in Anspruch.',
            },
          ],
          exerciseTitle: 'Deine persönliche „Gelbe Ampel“ definieren',
          exerciseLead: 'In der KVT legen wir fest, bei welchem Signal wir sofort auf „Gelb“ (Schongang) schalten – statt erst bei „Rot“ im Krankenhaus zu landen.',
          exerciseParagraphs: [
            'Trage deine persönlichen Frühwarnzeichen gern auch unten in deinen persönlichen Notfall- und Schutzplan im Tab „Selbstfürsorge“ ein.',
          ],
          exerciseTakeaway: 'Wer bei Gelb vom Gas geht, vermeidet den Stillstand bei Rot.',
          exerciseQuestion: 'Was ist deine feste Regel, sobald deine „Gelbe Ampel“ aufleuchtet?',
          exerciseOptions: [
            {
              id: 'w8_u1_s2_opt1',
              label: 'Sofort 48 Stunden Schongang: Nur Basis-Pflege, null Zusatzaufgaben',
              description: 'Konsequente Reduktion auf das Lebensnotwendige.',
              therapeuticFeedback: 'Zwei Tage konsequenter Schongang fangen viele drohende Erschöpfungskrisen ab.',
            },
            {
              id: 'w8_u1_s2_opt2',
              label: 'Meine hinterlegte Vertrauensperson informieren und um konkrete Abnahme bitten',
              description: 'Sicherheitsnetz aktivieren.',
              therapeuticFeedback: 'Teile deine Gelbe Ampel rechtzeitig mit deiner Vertrauensperson.',
            },
            {
              id: 'w8_u1_s2_opt3',
              label: 'Einen eigenen Hausarzttermin oder Verhinderungspflege/Tagespflege einplanen',
              description: 'Medizinische und strukturelle Entlastung.',
              therapeuticFeedback: 'Deine eigene medizinische Versorgung hat denselben Rang wie die deines Angehörigen.',
            },
          ],
          reflectionTitle: 'Eigene Gesundheit als Pflichttermin',
          reflectionLead: 'Wann warst du selbst zuletzt zur Vorsorge oder hast ein eigenes Symptom abklären lassen?',
          reflectionParagraphs: [
            'Für die Zeit eigener Arzttermine oder einer Kur/Reha für pflegende Angehörige gibt es gesetzliche Vertretungsmöglichkeiten (Verhinderungspflege / Kurzzeitpflege).',
          ],
          reflectionTakeaway: 'Deine eigene Gesundheit ist unkündbar wichtig.',
          reflectionQuestion: 'Welchen Schritt für deine körperliche Gesundheit nimmst du dir vor?',
          reflectionOptions: [
            {
              id: 'w8_u1_s3_opt1',
              label: 'Ich trage meine persönlichen Warnsignale unten in meinen Schutzplan ein.',
              description: 'Klares Selbstmonitoring.',
              therapeuticFeedback: 'Macht deine Gelbe Ampel jederzeit sichtbar.',
            },
            {
              id: 'w8_u1_s3_opt2',
              label: 'Ich vereinbare einen aufgeschobenen eigenen Arzt- oder Vorsorgetermin.',
              description: 'Konkrete Selbstfürsorge.',
              therapeuticFeedback: 'Ein starkes Signal der Wertschätzung gegenüber deinem eigenen Körper.',
            },
            {
              id: 'w8_u1_s3_opt3',
              label: 'Ich führe heute den 2-Minuten-Belastungs-Check durch, um meinen Verlauf zu prüfen.',
              description: 'Validierte Standortbestimmung.',
              therapeuticFeedback: 'Der Verlaufs-Check gibt dir und ggf. deinem Arzt eine objektive Orientierung.',
            },
          ],
        }),
      },
      {
        id: 'w8_u2_schongang_protokoll',
        weekNumber: 8,
        unitNumber: 2,
        category: 'reflection_check',
        categoryLabel: 'Reflexions-Check · 5 Min.',
        durationMinutes: 5,
        title: 'Das „Sparflammen-Protokoll“ für schwere Tage',
        subtitle: 'Wie du an Tagen mit wenig Kraft sicher durchkommst, ohne dich zu überfordern.',
        clinicalGoal: 'Flexible Anspruchsanpassung (Pacing) bei schwankender Tagesenergie.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Pacing: Kräfte einteilen statt durchpowern',
          psychoLead: 'An Tagen nach einer schlaflosen Nacht trotzdem 100 % Tagesprogramm durchzuziehen, rächt sich am Folgetag doppelt.',
          psychoParagraphs: [
            'Aus der Schmerz- und Erschöpfungstherapie stammt das „Pacing“: Passe dein Anspruchsniveau morgens ehrlich an deine reale Tagesenergie an.',
          ],
          psychoTakeaway: 'An einem 40-%-Energietag ist ein 40-%-Tagesprogramm ein voller Erfolg.',
          psychoQuestion: 'Wie gehst du bisher mit Tagen um, an denen du völlig übermüdet bist?',
          psychoOptions: [
            {
              id: 'w8_u2_s1_opt1',
              label: 'Ich beiße die Zähne zusammen und ziehe trotzdem alles durch',
              description: 'Durchhalte-Modus auf Kosten der Substanz.',
              therapeuticFeedback: 'Dieses Durchpowern führt oft zum gefürchteten Erschöpfungseinbruch am Wochenende.',
            },
            {
              id: 'w8_u2_s1_opt2',
              label: 'Ich ärgere mich über mich selbst, weil ich so langsam bin',
              description: 'Selbstabwertung bei Müdigkeit.',
              therapeuticFeedback: 'Müdigkeit nach einer unruhigen Nacht ist reine Biologie, kein Grund für Selbstkritik.',
            },
            {
              id: 'w8_u2_s1_opt3',
              label: 'Ich versuche schon, Unwichtiges wegzulassen',
              description: 'Guter Ansatz zum Pacing.',
              therapeuticFeedback: 'Genau dieses Prinzip machen wir jetzt zu deiner offiziellen Erlaubnis.',
            },
          ],
          exerciseTitle: 'Die 3 Säulen eines offiziellen Sparflammen-Tages',
          exerciseLead: 'Was reicht an einem schweren Tag völlig aus?',
          exerciseParagraphs: [
            '1. Sicherheit, Trinken & Medikamente sind gewährleistet. 2. Einfaches Essen (Brotzeit oder Tiefkühlgericht statt frisch kochen) und Katzenwäsche statt Vollbad. 3. Jede freie Minute wird zum Ausruhen genutzt.',
          ],
          exerciseTakeaway: 'Sicherheit und Ruhe schlagen an schweren Tagen jede Routine.',
          exerciseQuestion: 'Welche Vereinfachung erlaubst du dir an deinem nächsten Sparflammen-Tag?',
          exerciseOptions: [
            {
              id: 'w8_u2_s2_opt1',
              label: 'Einfache Mahlzeit / Brotzeit ohne Kochaufwand',
              description: 'Spart 45 Minuten Stehen in der Küche.',
              therapeuticFeedback: 'Praktisch, völlig ausreichend und sofort kraftsparend.',
            },
            {
              id: 'w8_u2_s2_opt2',
              label: 'Kurze Teilwäsche am Waschbecken statt aufwendigem Duschen',
              description: 'Entlastet beide Seiten an müden Tagen.',
              therapeuticFeedback: 'Auch in der professionellen Pflege wird das Tagesprogramm an die Tagesform angepasst.',
            },
            {
              id: 'w8_u2_s2_opt3',
              label: 'Nicht dringende Termine oder Besuche freundlich absagen',
              description: 'Zeitfenster für eigene Ruhe schaffen.',
              therapeuticFeedback: 'Ein ehrliches „Heute war die Nacht kurz, wir verschieben auf nächste Woche“ wird fast immer verstanden.',
            },
          ],
          reflectionTitle: 'Abschluss von Woche 8',
          reflectionLead: 'Zwei Drittel deines 12-Wochen-Programms liegen hinter dir.',
          reflectionParagraphs: [
            'Du hast gelernt, die Signale deines Körpers als wertvollen Kompass zu nutzen und deine Kräfte klug einzuteilen.',
          ],
          reflectionTakeaway: 'Kräfte einzuteilen ist die Kunst, auf einer langen Strecke gesund anzukommen.',
          reflectionQuestion: 'Was nimmst du als wichtigste Regel aus Woche 8 mit?',
          reflectionOptions: [
            {
              id: 'w8_u2_s3_opt1',
              label: 'Bei meiner „Gelben Ampel“ schalte ich sofort in den Schongang.',
              description: 'Frühzeitige Selbstregulation.',
              therapeuticFeedback: 'Dein wirksamster Schutz vor chronischer Überlastung.',
            },
            {
              id: 'w8_u2_s3_opt2',
              label: 'Nach einer schlechten Nacht gilt offiziell das Sparflammen-Protokoll.',
              description: 'Realistisches Pacing.',
              therapeuticFeedback: 'Nimmt den Leistungsdruck genau dann heraus, wenn du Ruhe brauchst.',
            },
            {
              id: 'w8_u2_s3_opt3',
              label: 'Meine eigenen Arzt- und Gesundheitstermine haben Priorität.',
              description: 'Medizinische Selbstfürsorge.',
              therapeuticFeedback: 'Unverzichtbar für deine langfristige Gesundheit.',
            },
          ],
        }),
      },
      {
        id: 'w8_u3_koerper_entlastung',
        weekNumber: 8,
        unitNumber: 3,
        category: 'cognitive_exercise',
        categoryLabel: 'Alltags-Transfer · 5 Min.',
        durationMinutes: 5,
        title: 'Körperlicher Schutz: Rücken, Schultern & Hilfsmittel-Check',
        subtitle: 'Wie du körperliche Überlastung beim Heben, Stützen und Bücken konsequent reduzierst.',
        clinicalGoal: 'Prävention muskuloskelettaler Erschöpfung durch Hilfsmitteleinsatz und somatische Achtsamkeit.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Dein Rücken ist kein Kran',
          psychoLead: 'Über 60 % der pflegenden Angehörigen leiden unter chronischen Rücken-, Schulter- oder Nackenschmerzen.',
          psychoParagraphs: [
            'Schmerz und psychische Erschöpfung verstärken sich gegenseitig: Chronischer Schmerz senkt die Stimmung, und seelischer Stress erhöht die Muskelspannung.',
            'Viele körperliche Kraftakte lassen sich durch verordnungsfähige Pflegehilfsmittel (Rutschbrett, Haltegurt, Pflegebett, Duschstuhl, 4.180 € Badumbau) dramatisch erleichtern.',
          ],
          psychoTakeaway: 'Körperliche Schonung durch Hilfsmittel ist keine Bequemlichkeit, sondern Berufsschutz für Pflegende.',
          psychoQuestion: 'Wo spürst du die körperliche Belastung der Pflege aktuell am deutlichsten?',
          psychoOptions: [
            {
              id: 'w8_u3_s1_opt1',
              label: 'Im unteren Rücken oder in den Knien beim Stützen, Heben oder Bücken',
              description: 'Mechanische Überlastung bei Transfers.',
              therapeuticFeedback: 'Prüfe unbedingt Transferhilfen (Rutschbrett, Aufrichthilfe, höhenverstellbares Bett) und einen kostenfreien Pflegekurs der Kasse.',
            },
            {
              id: 'w8_u3_s1_opt2',
              label: 'Im Nacken, Kiefer und in den Schultern durch ständige innere Anspannung',
              description: 'Stressbedingte Muskelspannung.',
              therapeuticFeedback: 'Hier hilft unser 60-Sekunden-Schulter-Drop mehrmals täglich beim Ausatmen.',
            },
            {
              id: 'w8_u3_s1_opt3',
              label: 'Als allgemeine körperliche Schwere und rasche Ermüdbarkeit',
              description: 'Systemische Erschöpfung.',
              therapeuticFeedback: 'Ein Hinweis auf Schlafdefizit oder Eisen-/Vitaminmangel – bitte auch beim Hausarzt checken lassen.',
            },
          ],
          exerciseTitle: 'Reflexions- & Schreibübung: Dein Körper-Entlastungsschritt',
          exerciseLead: 'Ziehe jetzt für 3 Sekunden die Schultern leicht hoch – und lass sie mit einem langen Ausatmen schwer nach unten sinken.',
          exerciseParagraphs: [
            'Überlege und notiere: Welcher eine Handgriff im Alltag fällt dir körperlich schwer und durch welches Hilfsmittel oder welche Hilfe lässt er sich erleichtern?',
          ],
          exerciseTakeaway: 'Kein Angehöriger sollte schweres Körpergewicht ohne Hilfsmittel allein heben.',
          exerciseQuestion: 'Welchen körperlichen Schutz setzt du in dieser Woche um?',
          exerciseOptions: [
            {
              id: 'w8_u3_s2_opt1',
              label: 'Ich prüfe im Tab „Leistungen“, welche Hilfsmittel (42 € Pauschale / 4.180 € Umbau) uns entlasten.',
              description: 'Technische Entlastung im Bad und Schlafzimmer.',
              therapeuticFeedback: 'Haltegriffe, Duschstuhl und Pflegehilfsmittel schonen deinen Körper jeden Tag.',
            },
            {
              id: 'w8_u3_s2_opt2',
              label: 'Ich führe dreimal täglich den bewussten Schulter- & Kiefer-Entspannungs-Check durch.',
              description: 'Mikro-Entspannung gegen Verspannungsschmerz.',
              therapeuticFeedback: 'Unterbricht die Spannungskette im Nacken effektiv.',
            },
            {
              id: 'w8_u3_s2_opt3',
              label: 'Ich überlasse körperlich schwere Transfers oder Vollbäder konsequent dem Pflegedienst.',
              description: 'Schutz vor Bandscheiben- und Gelenkschäden.',
              therapeuticFeedback: 'Eine kluge, gesundheitsschützende Grenze.',
            },
          ],
          reflectionTitle: 'Alltags-Transfer: Woche 8 abschließen',
          reflectionLead: 'Dein Körper ist dein wichtigstes Instrument – behandle ihn pfleglich.',
          reflectionParagraphs: [
            'Mit Frühwarn-Ampel, Sparflammen-Protokoll und körperlichem Schutz bist du rundum abgesichert.',
          ],
          reflectionTakeaway: 'Schütze deinen Rücken und deine Kraftreserven jeden Tag.',
          reflectionQuestion: 'Welchen konkreten Transfer nimmst du aus Woche 8 mit?',
          reflectionOptions: [
            {
              id: 'w8_u3_s3_opt1',
              label: 'Ich achte heute bei jedem Handgriff auf aufrechte Haltung und ruhiges Ausatmen.',
              description: 'Körperachtsamkeit im Alltag.',
              therapeuticFeedback: 'Woche 8 erfolgreich abgeschlossen!',
            },
            {
              id: 'w8_u3_s3_opt2',
              label: 'Ich beantrage fehlende Hilfsmittel oder lasse mich dazu beraten.',
              description: 'Strukturelle Körperentlastung.',
              therapeuticFeedback: 'Spart Kraft für viele Jahre.',
            },
            {
              id: 'w8_u3_s3_opt3',
              label: 'Ich lege bei ersten körperlichen Schmerzsignalen sofort eine Pause ein.',
              description: 'Schmerz als Stoppsignal achten.',
              therapeuticFeedback: 'Genau das verhindert chronische Überlastung.',
            },
          ],
        }),
      },
    ],
  },
  {
    weekNumber: 9,
    title: 'Trauer über den schleichenden Verlust (Abschied auf Raten)',
    subtitle: 'Raum für den stillen Schmerz, wenn Fähigkeiten und vertraute Seiten eines geliebten Menschen schwinden.',
    clinicalFocus: 'Akzeptanz- und Commitment-Elemente (ACT) & Verarbeitung von uneindeutigem Verlust (Ambiguous Loss)',
    summary:
      'In der Pflege trauern wir oft schon, während der Mensch noch da ist („Abschied auf Raten“). Woche 9 gibt dieser stillen Trauer einen sicheren, entlastenden Platz, ohne dass sie dich im Alltag überwältigt.',
    lessons: [
      {
        id: 'w9_u1_abschied_auf_raten',
        weekNumber: 9,
        unitNumber: 1,
        category: 'psychoeducation',
        categoryLabel: 'Psychoedukation · 5 Min.',
        durationMinutes: 5,
        title: 'Was „uneindeutiger Verlust“ mit deiner Seele macht',
        subtitle: 'Warum Trauer mitten im Pflegealltag völlig normal und gesund ist.',
        clinicalGoal: 'Validierung von antizipatorischer Trauer und Abbau von Scham über Traurigkeit oder Wut.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Der Mensch ist da – und fehlt manchmal trotzdem',
          psychoLead: 'Die Psychologin Pauline Boss prägte für pflegende Angehörige den Begriff „Ambiguous Loss“ (uneindeutiger Verlust).',
          psychoParagraphs: [
            'Du trauerst um gemeinsame Gespräche, um die frühere Stärke deiner Mutter, deines Vaters oder deines Partners – und um deine eigene unbeschwerte Lebensplanung.',
            'Weil von außen aber erwartet wird, dass du täglich tatkräftig funktionierst, wird diese Trauer oft weggedrückt und verwandelt sich dann in bleierne Schwere oder Gereiztheit.',
          ],
          psychoTakeaway: 'Traurigkeit in der Pflege ist kein Zeichen von Schwäche, sondern der Preis deiner Verbundenheit.',
          psychoQuestion: 'Welcher stille Verlust schmerzt dich im Hintergrund manchmal am meisten?',
          psychoOptions: [
            {
              id: 'w9_u1_s1_opt1',
              label: 'Dass mein Angehöriger nicht mehr der Mensch oder Ratgeber von früher sein kann',
              description: 'Verlust der früheren Persönlichkeit oder Stärke.',
              therapeuticFeedback: 'Es tut weh, einen starken Menschen schwach werden zu sehen. Diese Trauer verdient Mitgefühl.',
            },
            {
              id: 'w9_u1_s1_opt2',
              label: 'Dass unsere gemeinsamen Pläne für diese Lebensphase so nicht mehr möglich sind',
              description: 'Verlust von gemeinsamen Zukunftsträumen.',
              therapeuticFeedback: 'Auch der Abschied von eigenen Lebensplänen ist echte Trauerarbeit.',
            },
            {
              id: 'w9_u1_s1_opt3',
              label: 'Dass nach jeder kleinen Stabilisierung oft die nächste Verschlechterung kommt',
              description: 'Emotionale Achterbahnfahrt.',
              therapeuticFeedback: 'Dieses Auf und Ab kostet viel Kraft – umso wichtiger ist emotionale Ehrlichkeit zu dir selbst.',
            },
          ],
          exerciseTitle: 'Akzeptanz des Unveränderbaren – Fokus auf das Gestaltbare',
          exerciseLead: 'In der modernen KVT (ACT) lernen wir, den Kampf gegen das Unabänderliche loszulassen, um Kraft für das Heute zu gewinnen.',
          exerciseParagraphs: [
            'Du musst den Krankheitsverlauf nicht „gut finden“. Aber indem du anerkennst: „Es tut weh, dass es so ist – und ich gehe trotzdem freundlich mit mir durch diesen Tag“, hörst du auf, gegen die Realität anzurennen.',
          ],
          exerciseTakeaway: 'Schmerz anerkennen heißt nicht aufgeben – es heißt, keinen zusätzlichen Krieg gegen die Realität zu führen.',
          exerciseQuestion: 'Welcher Gedanke hilft dir, mit der Traurigkeit sanft umzugehen?',
          exerciseOptions: [
            {
              id: 'w9_u1_s2_opt1',
              label: '„Es ist völlig normal, dass ich manchmal traurig oder wütend über diese Krankheit bin.“',
              description: 'Erlaubnis für ehrliche Gefühle.',
              therapeuticFeedback: 'Gefühle, die da sein dürfen, ziehen viel schneller wieder weiter als unterdrückte Gefühle.',
            },
            {
              id: 'w9_u1_s2_opt2',
              label: '„Ich kann den Verlauf nicht aufhalten, aber ich kann uns heute ruhige Momente schenken.“',
              description: 'Fokus auf den heutigen Handlungsspielraum.',
              therapeuticFeedback: 'Lenkt die Kraft vom Ohnmachtsgefühl zurück in deine Selbstwirksamkeit.',
            },
            {
              id: 'w9_u1_s2_opt3',
              label: '„Hinter meiner Erschöpfung steckt viel Liebe und Loyalität.“',
              description: 'Wertschätzung der eigenen Haltung.',
              therapeuticFeedback: 'Verbindet dich mit dem Sinn und Wert deines Handelns.',
            },
          ],
          reflectionTitle: 'Abschluss von Woche 9',
          reflectionLead: 'Du musst deine Gefühle nicht vor dir selbst verstecken.',
          reflectionParagraphs: [
            'Sowohl Traurigkeit über das Verlorene als auch Dankbarkeit für kleine ruhige Augenblicke dürfen nebeneinander Platz haben.',
          ],
          reflectionTakeaway: 'Beides darf gleichzeitig wahr sein: Es ist schwer – und du meisterst es mit Würde.',
          reflectionQuestion: 'Was nimmst du aus dieser Einheit für dich mit?',
          reflectionOptions: [
            {
              id: 'w9_u1_s3_opt1',
              label: 'Ich verurteile mich nicht mehr, wenn mich Traurigkeit oder Wut überkommt.',
              description: 'Emotionale Selbstakzeptanz.',
              therapeuticFeedback: 'Ein tiefer Schritt zu innerem Frieden.',
            },
            {
              id: 'w9_u1_s3_opt2',
              label: 'Ich lasse den Kampf gegen das Unveränderbare ein Stück weit los.',
              description: 'Kraft sparen durch Akzeptanz.',
              therapeuticFeedback: 'Setzt gebundene Energie für deine eigene Erholung frei.',
            },
            {
              id: 'w9_u1_s3_opt3',
              label: 'Ich achte auf kleine, friedliche Augenblicke im Hier und Jetzt.',
              description: 'Gegenwartsfokus.',
              therapeuticFeedback: 'Oft liegt mitten im schweren Alltag ein stiller, guter Moment.',
            },
          ],
        }),
      },
      {
        id: 'w9_u2_anker_im_jetzt',
        weekNumber: 9,
        unitNumber: 2,
        category: 'reflection_check',
        categoryLabel: 'Reflexions-Check · 5 Min.',
        durationMinutes: 5,
        title: 'Was trotz Pflegebedürftigkeit noch trägt',
        subtitle: 'Den Blick auf bestehende Verbindungen und kleine würdevolle Momente stärken.',
        clinicalGoal: 'Ressourcenaktivierung und Sinnorientierung in chronischen Pflegesituationen.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Kleine Inseln der Verbundenheit',
          psychoLead: 'Selbst bei fortgeschrittener Pflegebedürftigkeit bleiben Sinneswahrnehmungen, vertraute Stimmen oder kleine Rituale oft lange erhalten.',
          psychoParagraphs: [
            'Wenn wir nicht mehr erwarten, dass ein Besuch oder Tag „wie vor fünf Jahren“ sein muss, entsteht Raum für kleine, druckfreie Begegnungen.',
          ],
          psychoTakeaway: 'Wenn der Anspruch an „früher“ sinkt, wird die Gegenwart leichter.',
          psychoQuestion: 'Was gelingt im Kontakt mit deinem Angehörigen manchmal noch auf einfache Weise?',
          psychoOptions: [
            {
              id: 'w9_u2_s1_opt1',
              label: 'Gemeinsam ein bekanntes Essen, einen Kaffee oder ein Stück Kuchen genießen',
              description: 'Vertraute Sinneserfahrung.',
              therapeuticFeedback: 'Vertraute Geschmäcker und Rituale geben beiden Seiten Ruhe und Sicherheit.',
            },
            {
              id: 'w9_u2_s1_opt2',
              label: 'Ruhige Anwesenheit im Raum, Musik hören oder in die Sonne schauen',
              description: 'Zusammensein ohne Gesprächsdruck.',
              therapeuticFeedback: 'Man muss nicht immer reden – stille Präsenz ist oft viel entspannender.',
            },
            {
              id: 'w9_u2_s1_opt3',
              label: 'Verlässliche, geordnete Versorgung ohne große Worte',
              description: 'Praktische Fürsorge.',
              therapeuticFeedback: 'Auch sachliche, verlässliche Fürsorge ist eine vollwertige und ehrenwerte Form der Hilfe.',
            },
          ],
          exerciseTitle: 'Erwartungsdruck aus Begegnungen nehmen',
          exerciseLead: 'Du musst deinen Angehörigen nicht ständig unterhalten oder aufmuntern.',
          exerciseParagraphs: [
            'Erlaube dir auch ruhiges Schweigen oder Nebeneinandersitzen, ohne das Gefühl zu haben, du müsstest für Stimmung sorgen.',
          ],
          exerciseTakeaway: 'Weniger Programm im Kontakt bedeutet oft mehr Ruhe für beide.',
          exerciseQuestion: 'Wie nimmst du diese Woche Druck aus dem Zusammensein?',
          exerciseOptions: [
            {
              id: 'w9_u2_s2_opt1',
              label: 'Ich erlaube uns ruhige Phasen ohne ständiges Reden oder Animieren.',
              description: 'Entspannung im Beisammensein.',
              therapeuticFeedback: 'Nimmt sofort den Unterhaltungsdruck von deinen Schultern.',
            },
            {
              id: 'w9_u2_s2_opt2',
              label: 'Ich vergleiche den heutigen Tag nicht ständig mit früheren Jahren.',
              description: 'Fokus auf das Heute.',
              therapeuticFeedback: 'Schützt vor unnötigem Schmerz durch permanente Vergleiche.',
            },
            {
              id: 'w9_u2_s2_opt3',
              label: 'Ich würdige meine sachliche, verlässliche Hilfe als wertvollen Beitrag.',
              description: 'Anerkennung der eigenen Art zu helfen.',
              therapeuticFeedback: 'Jeder Mensch pflegt auf seine eigene Art – Verlässlichkeit zählt.',
            },
          ],
          reflectionTitle: 'Rückblick auf Woche 9',
          reflectionLead: 'Du hast dem schwierigen Thema Trauer und Veränderung mutig Raum gegeben.',
          reflectionParagraphs: [
            'Ab nächster Woche richten wir den Blick verstärkt auf den langfristigen Schutz deiner eigenen Kraftquellen.',
          ],
          reflectionTakeaway: 'Ehrlichkeit gegenüber dem Schmerz macht den Rücken frei für neue Kraft.',
          reflectionQuestion: 'Wie fühlst du dich am Ende von Woche 9?',
          reflectionOptions: [
            {
              id: 'w9_u2_s3_opt1',
              label: 'Verstanden in einem Gefühl, über das sonst kaum jemand spricht',
              description: 'Entlastung durch Enttabuisierung.',
              therapeuticFeedback: 'Fast alle Pflegenden kennen diesen stillen Schmerz – du bist damit nicht allein.',
            },
            {
              id: 'w9_u2_s3_opt2',
              label: 'Ruhiger, weil ich nicht mehr gegen jede Veränderung ankämpfen muss',
              description: 'Entspannung durch Akzeptanz.',
              therapeuticFeedback: 'Das spart kostbare seelische Energie.',
            },
            {
              id: 'w9_u2_s3_opt3',
              label: 'Bereit für die letzten 3 Wochen zum Aufbau meines Langzeit-Schutzplans',
              description: 'Blick nach vorn.',
              therapeuticFeedback: 'Im letzten Quartal sichern wir deine Erfolge langfristig ab.',
            },
          ],
        }),
      },
      {
        id: 'w9_u3_akzeptanz_unveraenderliches',
        weekNumber: 9,
        unitNumber: 3,
        category: 'cognitive_exercise',
        categoryLabel: 'Alltags-Transfer · 5 Min.',
        durationMinutes: 5,
        title: 'Radikale Akzeptanz & der Kreis deines Einflusses',
        subtitle: 'Wie du deine Energie zu 100 % auf das lenkst, was du heute tatsächlich beeinflussen kannst.',
        clinicalGoal: 'Unterscheidung zwischen Kontrollbereich und Akzeptanzbereich (Stoische KVT / ACT).',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Die zwei Kreise in der Pflege',
          psychoLead: 'Fast unsere gesamte seelische Erschöpfung entsteht, wenn wir im äußeren Kreis kämpfen – dort, wo wir gar nichts ändern können.',
          psychoParagraphs: [
            'Im äußeren Kreis liegen: Die Diagnose, das Alter, vergangene Entscheidungen und das Temperament deines Angehörigen.',
            'Im inneren Kreis (deinem Einflussbereich) liegen: Deine heutigen Pausen, deine Grenzen, welche Hilfen du einschaltest und wie freundlich du heute mit dir selbst sprichst.',
          ],
          psychoTakeaway: 'Lass den äußeren Kreis los – und gestalte deinen inneren Kreis entschlossen.',
          psychoQuestion: 'Womit verlierst du aktuell die meiste Energie im „äußeren Kreis“?',
          psychoOptions: [
            {
              id: 'w9_u3_s1_opt1',
              label: 'Mit dem Wunsch, die Krankheit möge doch wieder wie vor einem Jahr werden',
              description: 'Hadern mit dem Krankheitsverlauf.',
              therapeuticFeedback: 'Dieser Wunsch ist menschlich, kostet aber Kraft. Akzeptanz des Ist-Stands macht handlungsfähig.',
            },
            {
              id: 'w9_u3_s1_opt2',
              label: 'Mit dem Versuch, die Grundpersönlichkeit meines Angehörigen oder meiner Verwandten zu ändern',
              description: 'Kampf gegen alte Charakterzüge.',
              therapeuticFeedback: 'Andere Menschen ändern wir selten – unsere eigene Grenze ihnen gegenüber können wir sofort ändern.',
            },
            {
              id: 'w9_u3_s1_opt3',
              label: 'Mit Grübeln über vergangene Entscheidungen („Hätten wir früher…“)',
              description: 'Rückwärtsgewandtes Grübeln.',
              therapeuticFeedback: 'Du hast damals nach bestem Wissen entschieden. Heute zählt nur der nächste Schritt.',
            },
          ],
          exerciseTitle: 'Reflexions- & Schreibübung: Dein Einfluss-Check',
          exerciseLead: 'Trenne ein aktuelles Sorgenthema in: „Kann ich nicht ändern“ vs. „Kann ich heute konkret tun“.',
          exerciseParagraphs: [
            'Notiere einen Punkt, den du heute akzeptierend loslässt, und eine kleine Sache in deinem Einflussbereich, die du heute für dich tust.',
          ],
          exerciseTakeaway: 'Klarheit über den eigenen Einflussbereich beendet das Gefühl der Ohnmacht.',
          exerciseQuestion: 'Worauf lenkst du heute bewusst deine Energie?',
          exerciseOptions: [
            {
              id: 'w9_u3_s2_opt1',
              label: 'Auf meine heutige Tagesgestaltung und meine eigene Ruheinsel',
              description: '100 % im eigenen Einflussbereich.',
              therapeuticFeedback: 'Hier wirkt jede investierte Minute sofort zu deinen Gunsten.',
            },
            {
              id: 'w9_u3_s2_opt2',
              label: 'Auf konkrete Entlastungsorganisation statt auf Hadern mit der Diagnose',
              description: 'Konstruktive Handlungsfähigkeit.',
              therapeuticFeedback: 'Verwandelt Sorge in wirksame Unterstützung.',
            },
            {
              id: 'w9_u3_s2_opt3',
              label: 'Auf einen freundlichen, nachsichtigen Umgang mit mir selbst an diesem Tag',
              description: 'Innere Selbstfürsorge.',
              therapeuticFeedback: 'Diesen Hebel hast du zu jeder Stunde selbst in der Hand.',
            },
          ],
          reflectionTitle: 'Alltags-Transfer: Der Gelassenheits-Anker',
          reflectionLead: 'Frage dich heute bei jedem Ärger kurz: „Liegt das in meinem inneren oder im äußeren Kreis?“',
          reflectionParagraphs: [
            'Wenn es im äußeren Kreis liegt, atme lang aus und lass den Kampf ruhen.',
          ],
          reflectionTakeaway: 'Gelassenheit entsteht, wenn wir nur noch das tragen, was auch in unserer Hand liegt.',
          reflectionQuestion: 'Wie schließt du Woche 9 ab?',
          reflectionOptions: [
            {
              id: 'w9_u3_s3_opt1',
              label: 'Ich konzentriere meine Kraft heute ganz auf meinen inneren Einflusskreis.',
              description: 'Fokussierte Selbstwirksamkeit.',
              therapeuticFeedback: 'Woche 9 ist damit vollständig abgeschlossen!',
            },
            {
              id: 'w9_u3_s3_opt2',
              label: 'Ich lasse Grübeln über die Vergangenheit heute bewusst ziehen.',
              description: 'Abschluss mit dem Gestern.',
              therapeuticFeedback: 'Schenkt dir sofortige Erleichterung im Heute.',
            },
            {
              id: 'w9_u3_s3_opt3',
              label: 'Ich begegne meiner Trauer mit Wärme und schaue nach vorn.',
              description: 'Akzeptanz und Zuversicht.',
              therapeuticFeedback: 'Ein starker Übergang in Woche 10.',
            },
          ],
        }),
      },
    ],
  },
  {
    weekNumber: 10,
    title: 'Eigene Kraftquellen & Mikro-Erholungsinseln im Pflegealltag',
    subtitle: 'Wie du positive Aktivitäten trotz Zeitmangel fest in deine Woche einbaust.',
    clinicalFocus: 'Systematische Verhaltensaktivierung & Schutz positiver Verstärker nach Lewinsohn',
    summary:
      'Erschöpfung lässt sich nicht nur durch Weglassen von Stress heilen – das Gehirn braucht auch positive Gegenpole. Woche 10 zeigt dir, wie du verlässliche Kraftquellen mit minimalem Zeitaufwand verankerst.',
    lessons: [
      {
        id: 'w10_u1_mikro_erholung',
        weekNumber: 10,
        unitNumber: 1,
        category: 'cognitive_exercise',
        categoryLabel: 'Kognitive Übung · 5 Min.',
        durationMinutes: 5,
        title: 'Das 3x15-Minuten-Kraftquellen-Prinzip',
        subtitle: 'Warum drei kleine Inseln pro Woche wirksamer sind als das Warten auf den nächsten Urlaub.',
        clinicalGoal: 'Aufbau regelmäßiger, niedrigschwelliger Erholungsaktivitäten im Wochenplan.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Nicht auf „irgendwann später“ warten',
          psychoLead: 'Der gefährlichste Satz in der Pflege lautet: „Wenn erst der Bescheid da ist / wenn es ruhiger wird, kümmere ich mich wieder um mich.“',
          psychoParagraphs: [
            'In der Verhaltenstherapie nach Lewinsohn wissen wir: Wenn positive Alltagserlebnisse über Wochen ausbleiben, sinkt der Antriebsstoffwechsel im Gehirn messbar ab.',
            'Schon drei feste 15-Minuten-Momente pro Woche halten das Belohnungs- und Erholungssystem aktiv.',
          ],
          psychoTakeaway: 'Erholung muss in den aktuellen Pflegealltag passen – nicht erst in eine ferne Zukunft.',
          psychoQuestion: 'Welche Art von kurzer Erholung gibt dir persönlich am meisten Kraft zurück?',
          psychoOptions: [
            {
              id: 'w10_u1_s1_opt1',
              label: 'Ruhe & Rückzug (Alleinsein, Stille, Natur, Lesen)',
              description: 'Reizreduktion nach vielen Ansprachen.',
              therapeuticFeedback: 'Für Menschen, die den ganzen Tag ansprechbar sein müssen, ist Stille die stärkste Medizin.',
            },
            {
              id: 'w10_u1_s1_opt2',
              label: 'Bewegung & Körpergefühl (Spaziergang, Dehnen, Radfahren, Garten)',
              description: 'Körperlicher Abbau von Stressspannung.',
              therapeuticFeedback: 'Bewegung baut Adrenalin ab und löst die typische Pflege-Starre im Rücken.',
            },
            {
              id: 'w10_u1_s1_opt3',
              label: 'Verbindung & Leichtigkeit (Gespräch mit Freunden, Humor, Musik, Café)',
              description: 'Austausch außerhalb der Pflegewelt.',
              therapeuticFeedback: 'Lachen und normale Gespräche holen dich sofort zurück ins pralle Leben.',
            },
          ],
          exerciseTitle: 'Deine 3 festen Wochen-Inseln einplanen',
          exerciseLead: 'Was nicht im Kalender steht, wird vom Pflegealltag verschluckt.',
          exerciseParagraphs: [
            'Lege drei kleine, realistische 15-Minuten-Inseln für diese Woche fest (z. B. Dienstag-, Donnerstag- und Samstagvormittag).',
          ],
          exerciseTakeaway: 'Plane deine eigenen 15 Minuten mit derselben Ernsthaftigkeit wie die Medikamentengabe.',
          exerciseQuestion: 'Wie schützt du deine 3x15-Minuten-Inseln vor dem Ausfallen?',
          exerciseOptions: [
            {
              id: 'w10_u1_s2_opt1',
              label: 'Ich kopple sie an einen festen Zeitpunkt (z. B. direkt nach dem Frühstück oder Mittagsruhe).',
              description: 'Gewohnheits-Kopplung.',
              therapeuticFeedback: 'Routinen brauchen keine tägliche Willenskraft mehr.',
            },
            {
              id: 'w10_u1_s2_opt2',
              label: 'Ich halte die Hürde extrem niedrig (direkt vor der Haustür oder im eigenen Sessel).',
              description: 'Keine lange Vorbereitungs- oder Fahrtzeit.',
              therapeuticFeedback: 'Je niedriger die Startschwelle, desto sicherer findet die Pause statt.',
            },
            {
              id: 'w10_u1_s2_opt3',
              label: 'Ich nutze die Zeit, während eine andere Person oder ein Dienst vor Ort ist.',
              description: 'Verknüpfung mit Entlastungszeiten.',
              therapeuticFeedback: 'Wichtig: Nutze Entlastungsstunden nicht nur zum Putzen oder Einkaufen, sondern mindestens 15 Minuten für dich!',
            },
          ],
          reflectionTitle: 'Qualität deiner Pausen schützen',
          reflectionLead: 'Eine Pause, in der du nebenbei Formulare liest oder grübelst, ist für dein Gehirn Arbeitszeit.',
          reflectionParagraphs: [
            'Gönne deinen Augen und Gedanken in diesen 15 Minuten echte Freiheit von allen Pflegethemen.',
          ],
          reflectionTakeaway: '15 Minuten echte Abschaltzeit wirken stärker als 2 Stunden halbherziger Pause mit schlechtem Gewissen.',
          reflectionQuestion: 'Welches Versprechen gibst du dir für deine nächste 15-Minuten-Insel?',
          reflectionOptions: [
            {
              id: 'w10_u1_s3_opt1',
              label: 'In diesen 15 Minuten sind Pflegeakten, Kassenbriefe und Sorgen tabu.',
              description: 'Mentale Schutzzone.',
              therapeuticFeedback: 'Genau das macht aus Zeit echte Regeneration.',
            },
            {
              id: 'w10_u1_s3_opt2',
              label: 'Ich genieße die Pause ohne Rechtfertigung vor mir selbst.',
              description: 'Pause ohne Schuldgefühl.',
              therapeuticFeedback: 'Du hast dir diese Erholung mehr als verdient.',
            },
            {
              id: 'w10_u1_s3_opt3',
              label: 'Ich starte heute noch mit meiner ersten 15-Minuten-Insel.',
              description: 'Direkte Umsetzung.',
              therapeuticFeedback: 'Jede konkrete Handlung stärkt deine Selbstwirksamkeit.',
            },
          ],
        }),
      },
      {
        id: 'w10_u2_sinnes_anker',
        weekNumber: 10,
        unitNumber: 2,
        category: 'reflection_check',
        categoryLabel: 'Reflexions-Check · 5 Min.',
        durationMinutes: 5,
        title: 'Die 5-Sinne-Achtsamkeitsübung für zwischendurch',
        subtitle: 'In 60 Sekunden aus dem Gedankenkarussell zurück in den eigenen Körper kommen.',
        clinicalGoal: 'Sensorische Re-Orientierung (5-4-3-2-1-Technik kompakt) gegen Grübeln und Anspannung.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Warum Sinneswahrnehmung das Grübeln sofort stoppt',
          psychoLead: 'Unser Gehirn kann nicht gleichzeitig intensiv ein Geräusch oder eine Wärme spüren und gleichzeitig in der Zukunft katastrophisieren.',
          psychoParagraphs: [
            'Indem du deine Aufmerksamkeit für 60 Sekunden auf deine Sinne (Sehen, Hören, Fühlen) lenkst, unterbrichst du automatische Stressschleifen sofort.',
          ],
          psychoTakeaway: 'Deine Sinne leben immer in der Gegenwart – Sorgen leben fast immer in der Zukunft.',
          psychoQuestion: 'Nimm jetzt für 10 Sekunden wahr: Was siehst, hörst und spürst du gerade in diesem Raum?',
          psychoOptions: [
            {
              id: 'w10_u2_s1_opt1',
              label: 'Ich spüre meine Füße auf dem Boden und die Rückenlehne hinter mir',
              description: 'Körperlicher Kontakt und Halt.',
              therapeuticFeedback: 'Der Boden trägt dich – ein einfacher, sofort beruhigender Anker.',
            },
            {
              id: 'w10_u2_s1_opt2',
              label: 'Ich nehme das Licht im Raum und die ruhigen Farben wahr',
              description: 'Visuelle Orientierung im Hier und Jetzt.',
              therapeuticFeedback: 'Holt den Blick aus dem inneren Sorgen-Kino zurück in den realen Raum.',
            },
            {
              id: 'w10_u2_s1_opt3',
              label: 'Ich spüre meinen eigenen ruhigen Atemfluss',
              description: 'Atem-Zentrierung.',
              therapeuticFeedback: 'Dein Atem ist der Anker, den du an jedem Ort der Welt bei dir hast.',
            },
          ],
          exerciseTitle: 'Der 3-Sinne-Kurzcheck im Alltag',
          exerciseLead: 'Nutze die 3-Sinne-Regel, wenn du dich gehetzt fühlst: 1 Ding bewusst sehen · 1 Geräusch bewusst hören · 1 Körperkontakt bewusst spüren.',
          exerciseParagraphs: [
            'Diese Übung dauert keine 30 Sekunden und ist für niemanden im Raum sichtbar – ideal auch während eines Arzttermins oder Gutachterbesuchs.',
          ],
          exerciseTakeaway: 'Unsichtbare Mikro-Übungen geben dir mitten im Trubel die innere Führung zurück.',
          exerciseQuestion: 'In welcher Situation nutzt du den 3-Sinne-Kurzcheck diese Woche?',
          exerciseOptions: [
            {
              id: 'w10_u2_s2_opt1',
              label: 'Im Wartezimmer beim Arzt oder vor wichtigen Telefonaten',
              description: 'Beruhigung vor Terminen.',
              therapeuticFeedback: 'Senkt das Lampenfieber und hält deine Stimme ruhig und klar.',
            },
            {
              id: 'w10_u2_s2_opt2',
              label: 'Wenn zu Hause mehrere Anforderungen gleichzeitig auf mich zukommen',
              description: 'Zentrierung mitten im Alltagstrubel.',
              therapeuticFeedback: 'Verhindert hektische Fehlreaktionen.',
            },
            {
              id: 'w10_u2_s2_opt3',
              label: 'Draußen beim Gehen, um den Kopf wirklich freizubekommen',
              description: 'Achtsames Gehen statt Grübel-Spaziergang.',
              therapeuticFeedback: 'Macht aus jedem kurzen Weg an der Luft eine echte Erholung.',
            },
          ],
          reflectionTitle: 'Abschluss von Woche 10',
          reflectionLead: 'Du hast dein Repertoire an positiven Kraftquellen fest verankert.',
          reflectionParagraphs: [
            'In Woche 11 übertragen wir diese Ruhe auf den Umgang mit Ärzten, Pflegekasse und Gutachtern.',
          ],
          reflectionTakeaway: 'Kleine Inseln im Alltag halten deine Kraft über lange Strecken stabil.',
          reflectionQuestion: 'Welches Werkzeug aus Woche 10 begleitet dich weiter?',
          reflectionOptions: [
            {
              id: 'w10_u2_s3_opt1',
              label: 'Meine 3x15-Minuten-Kraftinseln im Wochenplan',
              description: 'Geplante Regeneration.',
              therapeuticFeedback: 'Dein verlässliches Fundament gegen Erschöpfung.',
            },
            {
              id: 'w10_u2_s3_opt2',
              label: 'Der 3-Sinne-Kurzcheck für akute Stressmomente',
              description: 'Schnelle Erdung in 30 Sekunden.',
              therapeuticFeedback: 'Jederzeit und überall ohne Aufwand einsetzbar.',
            },
            {
              id: 'w10_u2_s3_opt3',
              label: 'Pausen wirklich frei von Papierkram und Pflegethemen halten',
              description: 'Schutz der Pausenqualität.',
              therapeuticFeedback: 'Macht jede kurze Pause doppelt wertvoll.',
            },
          ],
        }),
      },
      {
        id: 'w10_u3_soziale_verbundenheit',
        weekNumber: 10,
        unitNumber: 3,
        category: 'cognitive_exercise',
        categoryLabel: 'Alltags-Transfer · 5 Min.',
        durationMinutes: 5,
        title: 'Schutz vor sozialer Isolation im Pflegealltag',
        subtitle: 'Wie du trotz knapper Zeit in lebendigem Kontakt mit Freunden und der Welt draußen bleibst.',
        clinicalGoal: 'Prävention sozialer Isolation als zentralem Risikofaktor für Pflege-Depression.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Warum Einsamkeit der stille Begleiter vieler Pflegender ist',
          psychoLead: 'Obwohl du den ganzen Tag mit deinem Angehörigen zusammen bist, fühlen sich viele Pflegende tief einsam.',
          psychoParagraphs: [
            'Soziale Kontakte brechen oft schleichend weg, weil man Einladungen absagt oder glaubt, man habe ohnehin nichts Spannendes mehr zu erzählen.',
            'Doch soziale Verbundenheit auf Augenhöhe ist einer der stärksten biologischen Puffer gegen Stress und depressive Erschöpfung.',
          ],
          psychoTakeaway: 'Du brauchst Menschen, bei denen du nicht die Pflegekraft bist, sondern einfach du selbst.',
          psychoQuestion: 'Wie hat sich dein soziales Leben durch die Pflege verändert?',
          psychoOptions: [
            {
              id: 'w10_u3_s1_opt1',
              label: 'Ich sage Treffen oft ab, weil mir abends die Kraft fehlt oder ich nicht wegkann.',
              description: 'Rückzug durch Erschöpfung und Anwesenheitspflicht.',
              therapeuticFeedback: 'Kurze Treffen auf einen 20-Minuten-Kaffee oder ein Spaziergang vor der Haustür halten die Brücke ohne großen Aufwand.',
            },
            {
              id: 'w10_u3_s1_opt2',
              label: 'Ich habe das Gefühl, Außenstehende verstehen meinen Pflegealltag kaum.',
              description: 'Entfremdung vom Umfeld.',
              therapeuticFeedback: 'Hier tut beides gut: Mit Freunden bewusst über Nicht-Pflege sprechen – und für Pflegethemen ggf. einen Angehörigen-Gesprächskreis nutzen.',
            },
            {
              id: 'w10_u3_s1_opt3',
              label: 'Ich halte einzelne Kontakte aufrecht, möchte sie aber besser schützen.',
              description: 'Bestehende Ressourcen stabilisieren.',
              therapeuticFeedback: 'Sehr gut – feste kleine Rituale sichern diese wertvollen Kontakte.',
            },
          ],
          exerciseTitle: 'Reflexions- & Schreibübung: Dein 10-Minuten-Lebenszeichen',
          exerciseLead: 'Wähle einen wohlwollenden Menschen aus, dem du diese Woche ein kurzes Lebenszeichen sendest.',
          exerciseParagraphs: [
            'Du musst keinen stundenlangen Besuch organisieren. Eine ehrliche Nachricht („Denke gerade an dich – lass uns gern diese Woche 10 Minuten telefonieren“) öffnet die Tür.',
          ],
          exerciseTakeaway: 'Kleine, ehrliche Kontakte halten dein soziales Netz tragfähig.',
          exerciseQuestion: 'Welche Form von sozialer Kraftquelle nutzt du diese Woche?',
          exerciseOptions: [
            {
              id: 'w10_u3_s2_opt1',
              label: 'Ein 10-Minuten-Telefonat oder Sprachnachricht mit einem vertrauten Menschen',
              description: 'Niedrigschwelliger Kontakt von zu Hause aus.',
              therapeuticFeedback: 'Sofort machbar und durchbricht das Gefühl des Alleinseins.',
            },
            {
              id: 'w10_u3_s2_opt2',
              label: 'Ein kurzer gemeinsamer Kaffee oder Gang um den Block mit einer Freundin / einem Freund',
              description: 'Persönliche Begegnung im kleinen Zeitfenster.',
              therapeuticFeedback: 'Schenkt dir frische Eindrücke und echte Abwechslung.',
            },
            {
              id: 'w10_u3_s2_opt3',
              label: 'Austausch mit anderen Pflegenden (z. B. Angehörigengruppe oder Pflegestützpunkt)',
              description: 'Verstandenwerden ohne lange Erklärung.',
              therapeuticFeedback: 'Zu erleben, dass andere exakt dieselben Gefühle kennen, entlastet enorm.',
            },
          ],
          reflectionTitle: 'Alltags-Transfer: Woche 10 abschließen',
          reflectionLead: 'Du hast deine persönlichen Kraftquellen, Sinnes-Anker und sozialen Brücken aktiviert.',
          reflectionParagraphs: [
            'Sende dein kurzes Lebenszeichen am besten gleich im Anschluss an diese 5-Minuten-Einheit ab.',
          ],
          reflectionTakeaway: 'Verbundenheit schützt deine Seele mitten im Pflegealltag.',
          reflectionQuestion: 'Welchen Transfer-Schritt setzt du heute um?',
          reflectionOptions: [
            {
              id: 'w10_u3_s3_opt1',
              label: 'Ich sende heute noch eine kurze Nachricht an einen Menschen, der mir guttut.',
              description: 'Sofortige soziale Aktivierung.',
              therapeuticFeedback: 'Woche 10 ist damit komplett abgeschlossen!',
            },
            {
              id: 'w10_u3_s3_opt2',
              label: 'Ich halte meine 3x15-Minuten-Erholungsinseln für diese Woche verbindlich ein.',
              description: 'Verhaltensaktivierung.',
              therapeuticFeedback: 'Stärkt deine Kraftreserven nachhaltig.',
            },
            {
              id: 'w10_u3_s3_opt3',
              label: 'Ich nutze den 3-Sinne-Anker einmal täglich zum bewussten Innehalten.',
              description: 'Achtsamkeit im Alltag.',
              therapeuticFeedback: 'Dein schneller Ruhepol für zwischendurch.',
            },
          ],
        }),
      },
    ],
  },
  {
    weekNumber: 11,
    title: 'Kommunikation mit Ärzten, Kassen & Pflegediensten ohne Dauerstress',
    subtitle: 'Bürokratie, Anträge und Gutachtertermine sachlich und selbstbewusst meistern.',
    clinicalFocus: 'Kognitive Stressbewältigung bei Behörden-/Kassenkontakten & Selbstwirksamkeit',
    summary:
      'Viele Angehörige empfinden den Papierkram und das Warten auf Bescheide als fast genauso belastend wie die Pflege selbst. Woche 11 zeigt dir, wie du Behördenkontakte emotional entkoppelst und souverän auftrittst.',
    lessons: [
      {
        id: 'w11_u1_buerokratie_stress',
        weekNumber: 11,
        unitNumber: 1,
        category: 'cognitive_exercise',
        categoryLabel: 'Kognitive Übung · 5 Min.',
        durationMinutes: 5,
        title: 'Bürokratie-Angst abbauen: Du bist Partner auf Augenhöhe, kein Bittsteller',
        subtitle: 'Wie du Anträge, MD-Begutachtungen und Widersprüche innerlich ruhig begleitest.',
        clinicalGoal: 'Abbau von Ohnmachtsgefühlen gegenüber Institutionen durch kognitive Rollenklärung.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Vom „Bittsteller-Gefühl“ zur sachlichen Rechtswahrnehmung',
          psychoLead: 'Wenn ein Brief der Pflegekasse im Briefkasten liegt, steigt bei vielen Angehörigen sofort der Puls.',
          psychoParagraphs: [
            'Mach dir bewusst: Pflegeleistungen nach SGB XI sind keine Almosen, um die du betteln musst. Es sind gesetzlich verankerte Versicherungsansprüche, für die jahrzehntelang Beiträge gezahlt wurden.',
            'Auch der Gutachter des Medizinischen Dienstes (MD) ist kein Gegner, sondern prüft nach einem festen Punkteschema (NBA), wie viel Unterstützung im Wochendurchschnitt nötig ist.',
          ],
          psychoTakeaway: 'Du bist der wichtigste Experte für den Pflegealltag deines Angehörigen – tritt ruhig und sachlich auf Augenhöhe auf.',
          psychoQuestion: 'Was löst bei dir im Umgang mit Kassen, Ärzten oder Gutachtern den meisten Stress aus?',
          psychoOptions: [
            {
              id: 'w11_u1_s1_opt1',
              label: 'Die Sorge, beim Gutachtertermin Wichtiges zu vergessen oder falsch darzustellen',
              description: 'Prüfungsangst vor dem MD-Hausbesuch.',
              therapeuticFeedback: 'Genau dafür liegt dein 1-seitiger Spickzettel auf dem Tisch – du musst nichts auswendig vortragen.',
            },
            {
              id: 'w11_u1_s1_opt2',
              label: 'Ärger oder Hilflosigkeit bei langen Wartezeiten oder unverständlichen Schreiben',
              description: 'Frustration über Behördenprozesse.',
              therapeuticFeedback: 'Standardisierte Briefe von Behörden sind unpersönliche Verwaltungsakte – nimm ihren Tonfall niemals persönlich.',
            },
            {
              id: 'w11_u1_s1_opt3',
              label: 'Der Berg an Zetteln, Rechnungen und Nachweisen im Alltag',
              description: 'Überforderung durch Papierkram.',
              therapeuticFeedback: 'Ein festes 20-Minuten-Bürofenster pro Woche und die 5 Fächer verhindern, dass Bürokratie deinen Feierabend frisst.',
            },
          ],
          exerciseTitle: 'Das „20-Minuten-Bürofenster“ statt Dauerbeschäftigung',
          exerciseLead: 'Öffne Behördenpost nicht spät abends vor dem Schlafen.',
          exerciseParagraphs: [
            'Reserviere dir ein festes, begrenztes Zeitfenster bei Tageslicht (z. B. mittwochs 10:00–10:20 Uhr) für Pflege-Bürokratie. Außerhalb dieser Zeit wandern Briefe ungeöffnet oder erledigt in das passende Fach.',
          ],
          exerciseTakeaway: 'Begrenzte Bürozeiten verhindern, dass Kassenbriefe deine gesamte Woche überschatten.',
          exerciseQuestion: 'Welche Regel für Behörden- und Kassenpost führst du ab heute ein?',
          exerciseOptions: [
            {
              id: 'w11_u1_s2_opt1',
              label: 'Ich öffne und bearbeite Kassen- oder Arztpost niemals nach 18 Uhr.',
              description: 'Schutz des Feierabends und Nachtschlafs.',
              therapeuticFeedback: 'Abends erreichst du ohnehin niemanden mehr telefonisch – am nächsten Vormittag handelst du klarer.',
            },
            {
              id: 'w11_u1_s2_opt2',
              label: 'Ich gehe mit Spickzettel und 3 klaren Stichpunkten in jedes Telefonat oder Arztgespräch.',
              description: 'Struktur gibt Sicherheit.',
              therapeuticFeedback: 'Wer seine 3 Punkte vor sich liegen hat, lässt sich im Gespräch nicht abwimmeln.',
            },
            {
              id: 'w11_u1_s2_opt3',
              label: 'Ich betrachte einen zu niedrigen Bescheid sachlich: Dafür gibt es den fristwahrenden Widerspruch.',
              description: 'Gelassenheit durch Kenntnis der Rechtsmittel.',
              therapeuticFeedback: 'Ein Bescheid ist kein endgültiges Urteil – innerhalb 1 Monats lässt er sich sachlich prüfen und korrigieren.',
            },
          ],
          reflectionTitle: 'Souveränität durch Vorbereitung',
          reflectionLead: 'Du hast deinen Pflegefall bereits strukturiert geordnet.',
          reflectionParagraphs: [
            'Vertraue auf deine Vorbereitung: Mit Pflegetagebuch, Spickzettel und geordneten Fächern bist du besser vorbereitet als 90 % aller Antragsteller.',
          ],
          reflectionTakeaway: 'Gute Struktur im Außen schafft Ruhe im Inneren.',
          reflectionQuestion: 'Mit welcher inneren Haltung gehst du ins nächste Gespräch mit Arzt, Kasse oder MD?',
          reflectionOptions: [
            {
              id: 'w11_u1_s3_opt1',
              label: 'Ruhig, sachlich und auf Augenhöhe als Experte für unseren Alltag',
              description: 'Selbstbewusste Rolle.',
              therapeuticFeedback: 'Sachlichkeit und Vorbereitung verschaffen dir sofort Respekt.',
            },
            {
              id: 'w11_u1_s3_opt2',
              label: 'Entspannt, weil mein Spickzettel alle wichtigen Punkte festhält',
              description: 'Entlastung des Gedächtnisses.',
              therapeuticFeedback: 'Du musst im Termin nichts aus dem Stegreif leisten.',
            },
            {
              id: 'w11_u1_s3_opt3',
              label: 'Klar abgegrenzt durch mein festes Bürofenster bei Tageslicht',
              description: 'Zeitliche Begrenzung der Bürokratie.',
              therapeuticFeedback: 'So bleibt der Kopf am Abend frei für Erholung.',
            },
          ],
        }),
      },
      {
        id: 'w11_u2_gespraechs_anker',
        weekNumber: 11,
        unitNumber: 2,
        category: 'reflection_check',
        categoryLabel: 'Reflexions-Check · 5 Min.',
        durationMinutes: 5,
        title: 'Nach schwierigen Terminen emotional abschalten',
        subtitle: 'Wie du nach einem Gutachterbesuch oder Arztgespräch die Anspannung wieder aus dem Körper entlässt.',
        clinicalGoal: 'Post-Stress-Deaktivierung nach herausfordernden institutionellen Terminen.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Der Adrenalin-Überhang nach wichtigen Terminen',
          psychoLead: 'Während eines MD-Hausbesuchs oder Facharzttermins mobilisiert dein Körper volle Konzentration. Danach fällt man oft in ein Loch oder spult das Gespräch stundenlang im Kopf noch einmal ab.',
          psychoParagraphs: [
            'Dieses Nach-Grübeln („Hätte ich Punkt X noch deutlicher sagen sollen?“) ändert am gelaufenen Termin nichts mehr, verlängert aber deine Stressreaktion um Stunden.',
          ],
          psychoTakeaway: 'Wenn der Termin vorbei ist, hat dein Körper einen klaren Abschluss verdient.',
          psychoQuestion: 'Was passiert bei dir typischerweise nach einem wichtigen Arzt- oder Kassen-Termin?',
          psychoOptions: [
            {
              id: 'w11_u2_s1_opt1',
              label: 'Ich gehe das Gespräch im Kopf noch stundenlang durch („Hätte ich doch…“)',
              description: 'Nach-Grübeln (Post-Event-Processing).',
              therapeuticFeedback: 'Ein bekanntes Phänomen: Notiere 2 Sätze im Gesprächsprotokoll und schließe die Akte dann physisch zu.',
            },
            {
              id: 'w11_u2_s1_opt2',
              label: 'Plötzliche bleierne Müdigkeit, sobald die Anspannung abfällt',
              description: 'Natürlicher Erschöpfungsabfall nach Adrenalinspitze.',
              therapeuticFeedback: 'Plane nach wichtigen Terminen niemals direkt den nächsten großen Programmpunkt ein.',
            },
            {
              id: 'w11_u2_s1_opt3',
              label: 'Unruhe beim Warten auf das Ergebnis oder den Bescheid',
              description: 'Wartezeit-Anspannung.',
              therapeuticFeedback: 'Der 25-Arbeitstage-Timer überwacht die Frist für dich – du musst in der Zwischenzeit nicht täglich daran denken.',
            },
          ],
          exerciseTitle: 'Das 3-Schritte-Abschlussritual nach Terminen',
          exerciseLead: '1. Kurz notieren · 2. Mappe schließen · 3. Körperlich ausschütteln & belohnen.',
          exerciseParagraphs: [
            'Sobald der Gutachter oder das Telefonat beendet ist: Halte das Ergebnis in 30 Sekunden schriftlich fest, klappe den Ordner hörbar zu, lüfte kurz durch und gönne dir eine bewusste Pause.',
          ],
          exerciseTakeaway: 'Ein hörbar zugeklappter Ordner signalisiert deinem Gehirn: Aufgabe erledigt.',
          exerciseQuestion: 'Wie gestaltest du die 30 Minuten nach deinem nächsten wichtigen Pflegetermin?',
          exerciseOptions: [
            {
              id: 'w11_u2_s2_opt1',
              label: 'Ergebnis kurz notieren, Unterlagen wegräumen und 15 Minuten Pause machen',
              description: 'Sauberer kognitiver Abschluss.',
              therapeuticFeedback: 'Beendet das Nach-Grübeln zuverlässig.',
            },
            {
              id: 'w11_u2_s2_opt2',
              label: 'Kurzer Gang an die frische Luft oder Fenster weit öffnen zum Durchatmen',
              description: 'Körperlicher Reset.',
              therapeuticFeedback: 'Hilft dem Körper, das ausgeschüttete Adrenalin rasch abzubauen.',
            },
            {
              id: 'w11_u2_s2_opt3',
              label: 'Mir bewusst Anerkennung aussprechen, dass ich den Termin gemeistert habe',
              description: 'Positive Selbstbekräftigung.',
              therapeuticFeedback: 'Stärkt dein Vertrauen in deine eigene Handlungsfähigkeit.',
            },
          ],
          reflectionTitle: 'Abschluss von Woche 11',
          reflectionLead: 'Du bist für bürokratische und medizinische Gespräche innerlich wie äußerlich gestärkt.',
          reflectionParagraphs: [
            'Jetzt folgt mit Woche 12 der abschließende Baustein: Dein persönlicher Langzeit-Schutzplan.',
          ],
          reflectionTakeaway: 'Sachliche Vorbereitung ersetzt Ohnmacht durch Souveränität.',
          reflectionQuestion: 'Bereit für die Abschlusswoche 12?',
          reflectionOptions: [
            {
              id: 'w11_u2_s3_opt1',
              label: 'Ja – ich fühle mich gegenüber Kasse, Ärzten und Gutachtern deutlich sicherer.',
              description: 'Gestärkte Selbstwirksamkeit.',
              therapeuticFeedback: 'Ausgezeichnet. Auf nach Woche 12!',
            },
            {
              id: 'w11_u2_s3_opt2',
              label: 'Das feste Bürofenster ohne Abend-Post entlastet mich sofort.',
              description: 'Struktureller Schutz.',
              therapeuticFeedback: 'Behalte diese Regel dauerhaft bei.',
            },
            {
              id: 'w11_u2_s3_opt3',
              label: 'Das Abschlussritual nach Terminen nehme ich fest in meinen Alltag auf.',
              description: 'Schutz vor Nach-Grübeln.',
              therapeuticFeedback: 'Ein wertvolles Werkzeug für jeden zukünftigen Termin.',
            },
          ],
        }),
      },
      {
        id: 'w11_u3_bescheid_resilienz',
        weekNumber: 11,
        unitNumber: 3,
        category: 'cognitive_exercise',
        categoryLabel: 'Alltags-Transfer · 5 Min.',
        durationMinutes: 5,
        title: 'Emotionale Distanz bei Wartezeiten, Rückfragen oder Widerspruch',
        subtitle: 'Wie du dich von bürokratischen Verzögerungen oder unverständlichen Formularen nicht entmutigen lässt.',
        clinicalGoal: 'Stärkung der Frustrationstoleranz und prozeduralen Selbstwirksamkeit im Sozialrecht.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Verwaltungssprache ist kein persönliches Urteil',
          psychoLead: 'Wenn eine Kasse Nachweise anfordert oder ein Gutachten zunächst zu niedrig ausfällt, empfinden viele Angehörige das als persönliche Zurückweisung ihrer Pflegeleistung.',
          psychoParagraphs: [
            'In der KVT trennen wir strikt zwischen deinem menschlichen Wert als Pflegeperson und einem formalen Verwaltungsprozess nach SGB XI.',
            'Ein Rückfragebrief oder ein Widerspruchsverfahren ist im deutschen Sozialrecht ein völlig normaler, sachlicher Prüfschritt – kein Drama.',
          ],
          psychoTakeaway: 'Behördenbriefe prüft man mit kühlem Kopf am Schreibtisch – nicht mit dem Herzen.',
          psychoQuestion: 'Welcher Gedanke hilft dir am meisten, wenn ein Behördenschreiben Ärger auslöst?',
          psychoOptions: [
            {
              id: 'w11_u3_s1_opt1',
              label: '„Das ist ein Standardformular – ich beantworte es sachlich Schritt für Schritt.“',
              description: 'Emotionale Entkopplung.',
              therapeuticFeedback: 'Verhindert, dass ein Stück Papier deinen ganzen Tag verdirbt.',
            },
            {
              id: 'w11_u3_s1_opt2',
              label: '„Für Fristen (25 Arbeitstage / 1 Monat Widerspruch) habe ich meinen klaren Fahrplan.“',
              description: 'Sicherheit durch Struktur.',
              therapeuticFeedback: 'Mit klaren Fristen und Musterschreiben behältst du jederzeit das Steuer in der Hand.',
            },
            {
              id: 'w11_u3_s1_opt3',
              label: '„Ich darf den Brief erst morgen früh in meinem 20-Minuten-Bürofenster bearbeiten.“',
              description: 'Zeitlicher Puffer zwischen Lesen und Handeln.',
              therapeuticFeedback: 'Über Nacht legt sich der erste Ärger, und am Vormittag antwortest du souverän.',
            },
          ],
          exerciseTitle: 'Reflexions- & Schreibübung: Deine Bürokratie-Schutzregel',
          exerciseLead: 'Formuliere deine persönliche Regel für den Umgang mit Pflege-Papierkram.',
          exerciseParagraphs: [
            'Notiere, an welchem Wochentag dein 20-Minuten-Bürofenster liegt und wer dich bei Bedarf unterstützt (z. B. Pflegeberatung nach § 7a SGB XI oder Pflegestützpunkt).',
          ],
          exerciseTakeaway: 'Gute Organisation im 5-Fächer-System macht dich unangreifbar für Zettel-Chaos.',
          exerciseQuestion: 'Welchen Baustein setzt du für stressfreie Bürokratie um?',
          exerciseOptions: [
            {
              id: 'w11_u3_s2_opt1',
              label: 'Alle Unterlagen liegen griffbereit in meinen 5 Fächern.',
              description: 'Kein Suchen mehr vor Terminen.',
              therapeuticFeedback: 'Spart im Ernstfall Stunden an Suchstress.',
            },
            {
              id: 'w11_u3_s2_opt2',
              label: 'Ich nutze für Anträge und Widersprüche die vorbereiteten Mustervorlagen.',
              description: 'Kein Formulieren vor einem leeren Blatt.',
              therapeuticFeedback: 'Nimmt die Start-Hürde bei Schreiben an die Pflegekasse komplett weg.',
            },
            {
              id: 'w11_u3_s2_opt3',
              label: 'Ich nehme meinen Verlaufsbericht zum nächsten Hausarztgespräch mit.',
              description: 'Eigene Belastung beim Arzt sachlich belegen.',
              therapeuticFeedback: 'Hilft deinem Arzt sofort, deine Situation als Pflegeperson einzuschätzen.',
            },
          ],
          reflectionTitle: 'Alltags-Transfer: Woche 11 abschließen',
          reflectionLead: 'Du hast Behörden- und Kassenstress erfolgreich in klare, begrenzte Bahnen gelenkt.',
          reflectionParagraphs: [
            'Damit bist du bereit für die letzte Woche unseres 12-Wochen-KVT-Programms.',
          ],
          reflectionTakeaway: 'Sachlichkeit, Struktur und Pausen machen dich stark gegenüber jeder Bürokratie.',
          reflectionQuestion: 'Welchen Transfer-Schritt verankerst du aus Woche 11?',
          reflectionOptions: [
            {
              id: 'w11_u3_s3_opt1',
              label: 'Kein Öffnen von Kassen- oder Behördenpost nach 18 Uhr.',
              description: 'Konsequenter Abendschutz.',
              therapeuticFeedback: 'Woche 11 ist damit vollständig abgeschlossen!',
            },
            {
              id: 'w11_u3_s3_opt2',
              label: 'Ein festes 20-Minuten-Bürofenster pro Woche bei Tageslicht.',
              description: 'Klare Begrenzung.',
              therapeuticFeedback: 'Hält die übrigen 6 Tage und 23 Stunden frei.',
            },
            {
              id: 'w11_u3_s3_opt3',
              label: 'Hörbares Zuklappen der Aktenmappe nach jedem erledigten Termin.',
              description: 'Abschlussritual gegen Nach-Grübeln.',
              therapeuticFeedback: 'Schenkt deinem Kopf sofortigen Feierabend.',
            },
          ],
        }),
      },
    ],
  },
  {
    weekNumber: 12,
    title: 'Rückfallprophylaxe & persönlicher Langzeit-Schutzplan',
    subtitle: 'Deine wirksamsten KVT-Werkzeuge dauerhaft sichern und deinen persönlichen Krisen-Kompass verankern.',
    clinicalFocus: 'Rückfallprophylaxe, Konsolidierung des Versorgungseffekts & Notfallplan-Verankerung',
    summary:
      'In der Abschlusswoche 12 bündelst du deine wirksamsten Strategien zu einem persönlichen Langzeit-Schutzplan, damit du auch bei zukünftigen Veränderungen in der Pflegesituation stabil und geschützt bleibst.',
    lessons: [
      {
        id: 'w12_u1_schutzplan',
        weekNumber: 12,
        unitNumber: 1,
        category: 'cognitive_exercise',
        categoryLabel: 'Kognitive Übung · 5 Min.',
        durationMinutes: 5,
        title: 'Dein persönlicher 3-Säulen-Schutzplan für die Zukunft',
        subtitle: 'Was dich in turbulenten Pflegephasen verlässlich stabil hält.',
        clinicalGoal: 'Zusammenführung von Frühwarnzeichen, KVT-Bewältigungsstrategien und sozialem Sicherheitsnetz.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Pflege verläuft in Wellen – dein Werkzeugkoffer bleibt',
          psychoLead: 'Auch nach 12 Wochen KVT-Training wird es Tage geben, an denen ein Sturz, ein Krankenhausaufenthalt oder eine unruhige Nacht dich herausfordert.',
          psychoParagraphs: [
            'Rückfallprophylaxe bedeutet nicht, dass nie wieder Stress auftritt. Es bedeutet, dass du deine Warnsignale nach 2 Tagen statt nach 6 Monaten erkennst und sofort weißt, zu welchem Werkzeug du greifst.',
          ],
          psychoTakeaway: 'Resilienz heißt nicht, nie zu wanken – sondern schneller wieder ins eigene Gleichgewicht zu finden.',
          psychoQuestion: 'Welche 3 KVT-Werkzeuge aus den 12 Wochen gehören fest in deinen persönlichen Erste-Hilfe-Koffer?',
          psychoOptions: [
            {
              id: 'w12_u1_s1_opt1',
              label: 'Körper-Anker: 4-6-Atembremse, 90-Sekunden-Reset & Sparflammen-Tag bei Übermüdung',
              description: 'Säule 1: Schnelle physiologische Beruhigung.',
              therapeuticFeedback: 'Deine wichtigste Soforthilfe für das vegetative Nervensystem.',
            },
            {
              id: 'w12_u1_s1_opt2',
              label: 'Gedanken-Anker: Fairer Freundes-Maßstab gegen Schuldgefühle & Abend-Sorgentresor',
              description: 'Säule 2: Kognitive Entlastung.',
              therapeuticFeedback: 'Schützt dich vor Selbstvorwürfen und nächtlichen Grübelschleifen.',
            },
            {
              id: 'w12_u1_s1_opt3',
              label: 'Struktur-Anker: Klare Abgrenzungssätze, 3x15-Minuten-Inseln & Hilfe teilen',
              description: 'Säule 3: Gesunde Grenzen im Außen.',
              therapeuticFeedback: 'Sichert deinen Freiraum und verhindert chronische Alleinüberlastung.',
            },
          ],
          exerciseTitle: 'Deinen persönlichen Notfallplan überprüfen',
          exerciseLead: 'Unten im Tab „Selbstfürsorge“ findest du deinen persönlichen Notfallplan (Warnsignale & sichere Vertrauensperson).',
          exerciseParagraphs: [
            'Stelle sicher, dass dort deine wichtigsten Frühwarnzeichen („Gelbe Ampel“) und eine Person oder Stelle eingetragen sind, die du kontaktierst, wenn die Belastung zu hoch wird.',
          ],
          exerciseTakeaway: 'Ein vorab ausgefüllter Notfallplan nimmt im Ernstfall die Entscheidungsnot.',
          exerciseQuestion: 'Was ist dein erster Schritt, falls die Pflegebelastung zukünftig plötzlich ansteigt?',
          exerciseOptions: [
            {
              id: 'w12_u1_s2_opt1',
              label: 'Sofort ins Sparflammen-Protokoll wechseln und meine Vertrauensperson anrufen',
              description: 'Sofortige Lastreduktion + soziale Aktivierung.',
              therapeuticFeedback: 'Verhindert, dass du in einer Krise versuchst, alles allein durchzustehen.',
            },
            {
              id: 'w12_u1_s2_opt2',
              label: 'Entlastungsleistungen (Verhinderungspflege, Kurzzeitpflege, Tagespflege) aktivieren',
              description: 'Formelle Entlastung nutzen.',
              therapeuticFeedback: 'Gerade nach Krankenhausaufenthalten oder bei eigenem Ausfall greifen diese Budgets sofort.',
            },
            {
              id: 'w12_u1_s2_opt3',
              label: 'Professionelle Beratung (Pflegeberatung § 7a, Hausarzt oder Krisendienst) hinzuziehen',
              description: 'Fachliche Unterstützung ohne falsche Scham.',
              therapeuticFeedback: 'Frühzeitige Beratung schützt deine Gesundheit und die Versorgung zu Hause.',
            },
          ],
          reflectionTitle: 'Würdigung deines 12-Wochen-Weges',
          reflectionLead: 'Du hast dir über 12 Module hinweg Zeit für deine eigene mentale Gesundheit genommen.',
          reflectionParagraphs: [
            'Du kannst jederzeit jede Einheit dieses 12-Wochen-Pfads wiederholen und deinen wöchentlichen 2-Minuten-Belastungs-Check fortführen, um deinen Verlauf im Blick zu behalten.',
          ],
          reflectionTakeaway: 'Für einen anderen Menschen zu sorgen ist wertvoll – gut für dich selbst zu sorgen macht es überhaupt erst tragfähig.',
          reflectionQuestion: 'Mit welchem Leitsatz gehst du in die kommende Zeit?',
          reflectionOptions: [
            {
              id: 'w12_u1_s3_opt1',
              label: '„Meine eigene Gesundheit und Ruhe haben jeden Tag ihren festen, geschützten Platz.“',
              description: 'Nachhaltige Selbstfürsorge.',
              therapeuticFeedback: 'Herzlichen Glückwunsch zum erfolgreichen Abschluss dieser Einheit!',
            },
            {
              id: 'w12_u1_s3_opt2',
              label: '„Ich begleite meinen Angehörigen verlässlich – mit fairen Maßstäben und gesunden Grenzen.“',
              description: 'Balance aus Fürsorge und Abgrenzung.',
              therapeuticFeedback: 'Ein starkes, gesundes Fundament für deinen weiteren Weg.',
            },
            {
              id: 'w12_u1_s3_opt3',
              label: '„Ich erkenne meine Warnsignale früh und hole mir rechtzeitig Unterstützung.“',
              description: 'Aktive Rückfallprophylaxe.',
              therapeuticFeedback: 'Damit bist du für zukünftige Herausforderungen bestens gerüstet.',
            },
          ],
        }),
      },
      {
        id: 'w12_u2_abschluss_bilanz',
        weekNumber: 12,
        unitNumber: 2,
        category: 'reflection_check',
        categoryLabel: 'Reflexions-Check · 5 Min.',
        durationMinutes: 5,
        title: 'Abschluss-Reflexion: Dein positiver Versorgungseffekt',
        subtitle: 'Rückblick auf deine Entwicklung und Verankerung für kommende Arzt- und Beratungsgespräche.',
        clinicalGoal: 'Evaluation der subjektiven Belastungsreduktion und Selbstwirksamkeitssteigerung.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Was sich in 12 Wochen verändert hat',
          psychoLead: 'Auch wenn die Pflegesituation deines Angehörigen weiter besteht, hat sich dein innerer und struktureller Umgang damit weiterentwickelt.',
          psychoParagraphs: [
            'In klinischen DiGA-Verlaufsbeobachtungen zeigt sich der positive Versorgungseffekt vor allem darin, dass Überlastungsspitzen schneller abgefangen werden, Schuldgefühle abnehmen und Hilfsangebote gezielter genutzt werden.',
          ],
          psychoTakeaway: 'Selbstwirksamkeit bedeutet: Ich bin der Situation nicht hilflos ausgeliefert, sondern kann meinen Umgang damit steuern.',
          psychoQuestion: 'In welchem Bereich spürst du heute die größte Veränderung im Vergleich zum Start?',
          psychoOptions: [
            {
              id: 'w12_u2_s1_opt1',
              label: 'Ich gehe freundlicher mit mir um und mache mir weniger unberechtigte Schuldgefühle.',
              description: 'Kognitive Entlastung.',
              therapeuticFeedback: 'Eine der wichtigsten Veränderungen für deine seelische Gesundheit.',
            },
            {
              id: 'w12_u2_s1_opt2',
              label: 'Ich nehme mir bewusster kleine Pausen und atme in Stressmomenten ruhiger durch.',
              description: 'Bessere Stress- und Körperregulation.',
              therapeuticFeedback: 'Schützt dein Herz-Kreislauf- und Nervensystem jeden Tag.',
            },
            {
              id: 'w12_u2_s1_opt3',
              label: 'Ich setze klarere Grenzen und beziehe Hilfen oder Kassenleistungen gezielter ein.',
              description: 'Strukturelle Entlastung.',
              therapeuticFeedback: 'Sichert die häusliche Versorgung langfristig auf mehreren Schultern ab.',
            },
          ],
          exerciseTitle: 'Verlaufs-Check für dein nächstes Arztgespräch nutzen',
          exerciseLead: 'Deine gespeicherten Belastungs-Checks (PHQ-9 & Stress-Skala) geben dir eine objektive Verlaufskurve.',
          exerciseParagraphs: [
            'Du kannst diese Werte jederzeit deinem Hausarzt, Psychotherapeuten oder im Rahmen einer Vorsorge-/Reha-Beantragung für pflegende Angehörige vorlegen.',
          ],
          exerciseTakeaway: 'Validierte Verlaufswerte helfen Ärzten, deine Belastung als Pflegeperson ernst zu nehmen und gezielt zu unterstützen.',
          exerciseQuestion: 'Wie nutzt du den Bereich „Selbstfürsorge“ ab jetzt weiter?',
          exerciseOptions: [
            {
              id: 'w12_u2_s2_opt1',
              label: 'Einmal wöchentlich den 2-Minuten-Belastungs-Check als persönlichen Kompass durchführen',
              description: 'Kontinuierliches Selbstmonitoring.',
              therapeuticFeedback: 'Hält deine Gelbe Ampel zuverlässig im Blick.',
            },
            {
              id: 'w12_u2_s2_opt2',
              label: 'Bei Bedarf einzelne 5-Minuten-Einheiten (z. B. Grübelstopp oder Grenzen) gezielt wiederholen',
              description: 'Auffrischung nach Bedarf.',
              therapeuticFeedback: 'Alle 12 Wochenmodule stehen dir dauerhaft zum Nachschlagen und Üben offen.',
            },
            {
              id: 'w12_u2_s2_opt3',
              label: 'Meinen persönlichen Notfallplan aktuell halten',
              description: 'Langfristiges Sicherheitsnetz.',
              therapeuticFeedback: 'Gibt dir und deinem Umfeld dauerhafte Sicherheit.',
            },
          ],
          reflectionTitle: 'Herzlichen Glückwunsch zum Abschluss des 12-Wochen-Pfads',
          reflectionLead: 'Du hast das gesamte leitlinienbasierte KVT-Curriculum für pflegende Angehörige durchlaufen.',
          reflectionParagraphs: [
            'Pass gut auf dich auf – deine Kraft, deine Ruhe und deine Gesundheit sind das Herzstück jeder guten Begleitung.',
          ],
          reflectionTakeaway: '12 von 12 Wochenmodulen erfolgreich verankert.',
          reflectionQuestion: 'Möchtest du diese Einheit jetzt als abgeschlossen speichern?',
          reflectionOptions: [
            {
              id: 'w12_u2_s3_opt1',
              label: 'Ja, Einheit abschließen und meinen 12-Wochen-Erfolg speichern',
              description: 'Programm-Meilenstein sichern.',
              therapeuticFeedback: 'Großartige Leistung. Dein Fortschritt wird sofort im Verlaufs-Kompass gespeichert.',
            },
            {
              id: 'w12_u2_s3_opt2',
              label: 'Ja, und ich bleibe meinem 3-Säulen-Schutzplan im Alltag treu',
              description: 'Nachhaltige Verankerung.',
              therapeuticFeedback: 'Dein Werkzeugkoffer begleitet dich verlässlich weiter.',
            },
            {
              id: 'w12_u2_s3_opt3',
              label: 'Ja, und ich führe meinen Belastungs-Kompass regelmäßig fort',
              description: 'Kontinuierliche Selbstfürsorge.',
              therapeuticFeedback: 'Wunderbar – alles Gute und viel Kraft für deinen weiteren Weg!',
            },
          ],
        }),
      },
      {
        id: 'w12_u3_fruehwarn_kompass',
        weekNumber: 12,
        unitNumber: 3,
        category: 'cognitive_exercise',
        categoryLabel: 'Alltags-Transfer · 5 Min.',
        durationMinutes: 5,
        title: 'Rückfallprophylaxe: Dein Notfall-Kompass bei plötzlichen Krisen',
        subtitle: 'Was du konkret tust, wenn ein Sturz, ein Krankenhausaufenthalt oder eigene Krankheit den Plan umwirft.',
        clinicalGoal: 'Langfristige Rückfallprophylaxe und Sicherung der Handlungsfähigkeit bei akuten Krisen.',
        steps: buildDeterministicLessonSteps({
          psychoTitle: 'Auf plötzliche Wendepunkte vorbereitet sein',
          psychoLead: 'In jeder längeren Pflegesituation kann es zu plötzlichen Veränderungen kommen – entscheidend ist, dass du dann nicht wieder in die totale Selbstaufgabe zurückfällst.',
          psychoParagraphs: [
            'Rückfallprophylaxe in der KVT bedeutet: Wir legen heute in ruhiger Verfassung deinen 3-Schritte-Krisenplan fest, damit du im Ernstfall nur noch ablesen musst.',
            '1. Atembremse (4-6-Atmung), 2. Sofort Sparflammen-Protokoll & Vertrauensperson informieren, 3. Gesetzliche Kurzzeit-/Verhinderungspflege oder Pflegeberatung aktivieren.',
          ],
          psychoTakeaway: 'Wer einen klaren Plan für stürmische Tage hat, genießt die ruhigen Tage viel unbeschwerter.',
          psychoQuestion: 'Welches alte Muster möchtest du in Zukunft am wachsamsten verhindern?',
          psychoOptions: [
            {
              id: 'w12_u3_s1_opt1',
              label: 'Bei steigender Last wieder alle eigenen Pausen und Arzttermine zu streichen',
              description: 'Frühzeitiger Schutz der eigenen Basis.',
              therapeuticFeedback: 'Gerade in turbulenten Wochen brauchst du deine 15-Minuten-Insel und deinen Schlafschutz am dringendsten.',
            },
            {
              id: 'w12_u3_s1_opt2',
              label: 'Mir einzureden, ich müsste auch eine Verschlechterung ganz allein auffangen',
              description: 'Schutz vor der Einzelkämpfer-Falle.',
              therapeuticFeedback: 'Jede Verschlechterung beim Pflegebedürftigen ist das Signal, mehr externe Hilfe und einen höheren Pflegegrad einzubinden.',
            },
            {
              id: 'w12_u3_s1_opt3',
              label: 'Körperliche Warnsignale und nächtliches Grübeln über Wochen zu ignorieren',
              description: 'Wachsamkeit für die Gelbe Ampel.',
              therapeuticFeedback: 'Dein wöchentlicher 2-Minuten-Belastungs-Check zeigt dir Veränderungen sofort an.',
            },
          ],
          exerciseTitle: 'Reflexions- & Schreibübung: Dein Satz an dein zukünftiges Ich',
          exerciseLead: 'Welchen ermutigenden Satz möchtest du dir selbst für einen zukünftigen anstrengenden Tag hinterlegen?',
          exerciseParagraphs: [
            'Notiere deinen persönlichen Anker-Satz in das Reflexionsfeld – er wird auch in deinem Verlaufsbericht festgehalten.',
          ],
          exerciseTakeaway: 'Deine eigene Stimme ist dein verlässlichster Begleiter durch jede Pflegephase.',
          exerciseQuestion: 'Welchen Leitsatz hinterlegst du für dein zukünftiges Ich?',
          exerciseOptions: [
            {
              id: 'w12_u3_s2_opt1',
              label: '„Atme erst ruhig aus – du musst heute nicht alles allein und nicht alles sofort lösen.“',
              description: 'Sofort-Entlastung bei Akutstress.',
              therapeuticFeedback: 'Ein kraftvoller, geerdeter Anker für stürmische Momente.',
            },
            {
              id: 'w12_u3_s2_opt2',
              label: '„Meine eigene Gesundheit ist das Fundament – ich darf jederzeit Hilfe dazuholen.“',
              description: 'Erlaubnis zur Entlastung.',
              therapeuticFeedback: 'Schützt dich zuverlässig vor Überforderung.',
            },
            {
              id: 'w12_u3_s2_opt3',
              label: '„Ich habe schon so vieles bewältigt – Schritt für Schritt finden wir auch hier einen Weg.“',
              description: 'Vertrauen in die eigene Selbstwirksamkeit.',
              therapeuticFeedback: 'Stärkt deine Zuversicht aus deiner eigenen Erfahrung heraus.',
            },
          ],
          reflectionTitle: 'Alltags-Transfer: Abschluss aller 36 KVT-Einheiten',
          reflectionLead: 'Du hast das vollständige 12-Wochen-Curriculum (36 Einheiten) für pflegende Angehörige gemeistert.',
          reflectionParagraphs: [
            'Drucke dir bei Bedarf deinen 1-seitigen Verlaufsbericht für dein nächstes Hausarztgespräch aus und behalte deine Pauseninseln liebevoll bei.',
          ],
          reflectionTakeaway: '36 von 36 KVT-Einheiten im deterministischen 12-Wochen-Programm verankert.',
          reflectionQuestion: 'Wie schließt du das 12-Wochen-Programm heute ab?',
          reflectionOptions: [
            {
              id: 'w12_u3_s3_opt1',
              label: 'Mit Stolz auf mein Durchhaltevermögen und einem klaren Schutzplan für meinen Alltag.',
              description: 'Vollständiger Programm-Abschluss.',
              therapeuticFeedback: 'Herzlichen Glückwunsch zum vollständigen Abschluss aller 12 Wochen!',
            },
            {
              id: 'w12_u3_s3_opt2',
              label: 'Mit meinem ausgedruckten Verlaufsbericht für mein nächstes Arztgespräch.',
              description: 'Brücke zur medizinischen Versorgung.',
              therapeuticFeedback: 'Nutze dafür jederzeit den Button „Verlaufsbericht für Arztgespräch drucken“.',
            },
            {
              id: 'w12_u3_s3_opt3',
              label: 'Mit der festen Gewohnheit, meinen Belastungs-Check und meine Ruheinseln fortzuführen.',
              description: 'Langfristige Nachhaltigkeit.',
              therapeuticFeedback: 'Alles Gute, viel Kraft und Gesundheit für deinen weiteren Weg!',
            },
          ],
        }),
      },
    ],
  },
];

/**
 * Validierte, strukturierte Kurz-Skala für den 2-Minuten-Belastungs-Check
 * (angelehnt an PHQ-9 / Pflege-Stress-Skala für Arztgespräche und Studien-Endpunkte).
 */
export interface ValidatedCheckInQuestion {
  id: string;
  title: string;
  subtitle: string;
  options: {
    score: 0 | 1 | 2 | 3;
    label: string;
  }[];
}

export const CAREGIVER_PHQ9_CHECKIN_QUESTIONS: readonly ValidatedCheckInQuestion[] = [
  {
    id: 'phq_1_interest',
    title: '1. Wenig Interesse oder Freude an Dingen, die dir sonst guttun',
    subtitle: 'Wie oft hattest du in den letzten 7 Tagen kaum noch Freude oder eigenen Antrieb?',
    options: [
      { score: 0, label: 'Überhaupt nicht (0 Pkt.)' },
      { score: 1, label: 'An einzelnen Tagen (1 Pkt.)' },
      { score: 2, label: 'An mehr als der Hälfte der Tage (2 Pkt.)' },
      { score: 3, label: 'Beinahe jeden Tag (3 Pkt.)' },
    ],
  },
  {
    id: 'phq_2_mood',
    title: '2. Niedergeschlagenheit, Schwermut oder Hoffnungslosigkeit',
    subtitle: 'Wie oft hast du dich durch die Pflegesituation bedrückt oder hoffnungslos gefühlt?',
    options: [
      { score: 0, label: 'Überhaupt nicht (0 Pkt.)' },
      { score: 1, label: 'An einzelnen Tagen (1 Pkt.)' },
      { score: 2, label: 'An mehr als der Hälfte der Tage (2 Pkt.)' },
      { score: 3, label: 'Beinahe jeden Tag (3 Pkt.)' },
    ],
  },
  {
    id: 'phq_3_sleep_fatigue',
    title: '3. Schlafprobleme, Müdigkeit oder das Gefühl, keine Energie mehr zu haben',
    subtitle: 'Einschlaf-/Durchschlafstörungen, nächtliches Grübeln oder tiefe körperliche Erschöpfung.',
    options: [
      { score: 0, label: 'Überhaupt nicht (0 Pkt.)' },
      { score: 1, label: 'An einzelnen Tagen (1 Pkt.)' },
      { score: 2, label: 'An mehr als der Hälfte der Tage (2 Pkt.)' },
      { score: 3, label: 'Beinahe jeden Tag (3 Pkt.)' },
    ],
  },
];

export function createInitialCaregiverTherapyState(): CaregiverTherapyState {
  return {
    programStatus: 'active',
    activationCode: '',
    currentWeek: 1,
    completedLessonIds: ['w1_u1_alarmmodus'],
    checkIns: [
      {
        date: '19.11.2026',
        phq9Score: 11,
        stressScore: 7,
      },
      {
        date: '26.11.2026',
        phq9Score: 9,
        stressScore: 6,
      },
    ],
    personalEmergencyPlan: {
      warningSigns: 'Nächtliches Grübeln ab 2 Uhr, Nackenverspannung und Gereiztheit bei kleinen Fragen.',
      safePerson: '[Vertrauensperson / Hausarztpraxis / Pflegestützpunkt eintragen]',
    },
    safetyGateStatus: 'cleared',
    lessonJournalEntries: {
      w1_u1_alarmmodus: 'In diesen fünf Minuten ist für alles Wichtige gesorgt – meine Pause schützt meine Gesundheit.',
    },
  };
}

export function normalizeCaregiverTherapyState(
  raw?: Partial<CaregiverTherapyState> | null
): CaregiverTherapyState {
  const initial = createInitialCaregiverTherapyState();
  if (!raw || typeof raw !== 'object') {
    return initial;
  }

  const validStatus: CaregiverProgramStatus =
    raw.programStatus === 'not_started' ||
    raw.programStatus === 'active' ||
    raw.programStatus === 'completed'
      ? raw.programStatus
      : initial.programStatus;

  const numericWeek = Number(raw.currentWeek);
  const currentWeek =
    Number.isFinite(numericWeek) && numericWeek >= 1 && numericWeek <= 12
      ? Math.round(numericWeek)
      : initial.currentWeek;

  const completedLessonIds = Array.isArray(raw.completedLessonIds)
    ? Array.from(new Set(raw.completedLessonIds.filter((id): id is string => typeof id === 'string')))
    : initial.completedLessonIds;

  const checkIns: CaregiverCheckInEntry[] = Array.isArray(raw.checkIns)
    ? raw.checkIns
        .filter((c): c is CaregiverCheckInEntry => Boolean(c && typeof c === 'object'))
        .map((c) => ({
          date: typeof c.date === 'string' && c.date.trim() ? c.date.trim() : '01.12.2026',
          phq9Score: Math.max(0, Math.min(27, Math.round(Number(c.phq9Score) || 0))),
          stressScore: Math.max(0, Math.min(10, Math.round(Number(c.stressScore) || 0))),
        }))
    : initial.checkIns;

  const personalEmergencyPlan: CaregiverEmergencyPlan = {
    warningSigns:
      typeof raw.personalEmergencyPlan?.warningSigns === 'string'
        ? raw.personalEmergencyPlan.warningSigns
        : initial.personalEmergencyPlan.warningSigns,
    safePerson:
      typeof raw.personalEmergencyPlan?.safePerson === 'string'
        ? raw.personalEmergencyPlan.safePerson
        : initial.personalEmergencyPlan.safePerson,
  };

  const safetyGateStatus: CaregiverSafetyGateStatus =
    raw.safetyGateStatus === 'pending' ||
    raw.safetyGateStatus === 'cleared' ||
    raw.safetyGateStatus === 'crisis_blocked'
      ? raw.safetyGateStatus
      : 'cleared';

  const lessonJournalEntries: Record<string, string> =
    raw.lessonJournalEntries && typeof raw.lessonJournalEntries === 'object'
      ? Object.fromEntries(
          Object.entries(raw.lessonJournalEntries).filter(
            ([k, v]) => typeof k === 'string' && typeof v === 'string'
          )
        )
      : initial.lessonJournalEntries || {};

  return {
    programStatus: validStatus,
    activationCode: typeof raw.activationCode === 'string' ? raw.activationCode : initial.activationCode,
    currentWeek,
    completedLessonIds,
    checkIns,
    personalEmergencyPlan,
    safetyGateStatus,
    lessonJournalEntries,
  };
}

export function getAllCurriculumLessons(): KvtLessonUnit[] {
  return CAREGIVER_KVT_CURRICULUM.flatMap((week) => week.lessons);
}

/**
 * Ermittelt deterministisch die nächste empfohlene 5-Minuten-Übung für die Fokus-Karte.
 */
export function getRecommendedTodayLesson(therapy: CaregiverTherapyState): {
  weekModule: KvtWeekModule;
  lesson: KvtLessonUnit;
  isAlreadyCompleted: boolean;
} {
  const completedSet = new Set(therapy.completedLessonIds);

  // 1. Suche in der aktuell gewählten Woche nach der ersten noch offenen Einheit
  const currentWeekModule =
    CAREGIVER_KVT_CURRICULUM.find((w) => w.weekNumber === therapy.currentWeek) ||
    CAREGIVER_KVT_CURRICULUM[0];

  const openInCurrentWeek = currentWeekModule.lessons.find((l) => !completedSet.has(l.id));
  if (openInCurrentWeek) {
    return {
      weekModule: currentWeekModule,
      lesson: openInCurrentWeek,
      isAlreadyCompleted: false,
    };
  }

  // 2. Falls alle Einheiten der aktuellen Woche erledigt sind, suche im gesamten Lehrplan
  for (const week of CAREGIVER_KVT_CURRICULUM) {
    const openLesson = week.lessons.find((l) => !completedSet.has(l.id));
    if (openLesson) {
      return {
        weekModule: week,
        lesson: openLesson,
        isAlreadyCompleted: false,
      };
    }
  }

  // 3. Falls alle 12 Wochen komplett erledigt sind, gib die erste Einheit der aktuellen Woche zur Wiederholung zurück
  return {
    weekModule: currentWeekModule,
    lesson: currentWeekModule.lessons[0],
    isAlreadyCompleted: true,
  };
}

/**
 * Markiert eine KVT-Einheit deterministisch als abgeschlossen und aktualisiert currentWeek & programStatus.
 */
export function completeKvtLessonInTherapy(
  therapy: CaregiverTherapyState,
  lessonId: string
): CaregiverTherapyState {
  const allLessons = getAllCurriculumLessons();
  const targetLesson = allLessons.find((l) => l.id === lessonId);
  const nextCompleted = Array.from(new Set([...therapy.completedLessonIds, lessonId]));
  const completedSet = new Set(nextCompleted);

  const allCompleted = allLessons.every((l) => completedSet.has(l.id));

  let nextWeek = therapy.currentWeek;
  if (targetLesson) {
    const weekModule = CAREGIVER_KVT_CURRICULUM.find((w) => w.weekNumber === targetLesson.weekNumber);
    const weekFullyDone = weekModule ? weekModule.lessons.every((l) => completedSet.has(l.id)) : false;
    if (weekFullyDone && targetLesson.weekNumber < 12) {
      nextWeek = Math.max(therapy.currentWeek, targetLesson.weekNumber + 1);
    } else {
      nextWeek = Math.max(therapy.currentWeek, targetLesson.weekNumber);
    }
  }

  return {
    ...therapy,
    programStatus: allCompleted ? 'completed' : 'active',
    currentWeek: Math.min(12, Math.max(1, nextWeek)),
    completedLessonIds: nextCompleted,
  };
}

/**
 * Speichert eine persönliche Reflexions-/Schreibnotiz einer KVT-Einheit lokal im Therapie-Zustand.
 */
export function saveLessonJournalInTherapy(
  therapy: CaregiverTherapyState,
  lessonId: string,
  journalText: string
): CaregiverTherapyState {
  return {
    ...therapy,
    lessonJournalEntries: {
      ...(therapy.lessonJournalEntries || {}),
      [lessonId]: journalText,
    },
  };
}

/**
 * Aktualisiert den Status des regulatorischen Sicherheits- & Eignungs-Check-ins (DiGA-Gate).
 */
export function updateSafetyGateInTherapy(
  therapy: CaregiverTherapyState,
  status: CaregiverSafetyGateStatus
): CaregiverTherapyState {
  return {
    ...therapy,
    safetyGateStatus: status,
  };
}

/**
 * Fügt einen neuen validierten Belastungs-Check (PHQ-9 & Stress-Skala) hinzu.
 */
export function recordCaregiverCheckIn(
  therapy: CaregiverTherapyState,
  entry: CaregiverCheckInEntry
): CaregiverTherapyState {
  const clampedPhq9 = Math.max(0, Math.min(27, Math.round(entry.phq9Score)));
  const clampedStress = Math.max(0, Math.min(10, Math.round(entry.stressScore)));
  const cleanDate = entry.date.trim() || new Date().toLocaleDateString('de-DE');

  return {
    ...therapy,
    programStatus: therapy.programStatus === 'not_started' ? 'active' : therapy.programStatus,
    checkIns: [
      ...therapy.checkIns,
      {
        date: cleanDate,
        phq9Score: clampedPhq9,
        stressScore: clampedStress,
      },
    ],
  };
}

/**
 * Klassifiziert den PHQ-9-Wert klinisch-orientierend für den Verlaufs-Kompass (ohne Diagnoseanspruch).
 */
export function classifyPhq9LoadLevel(phq9Score: number): {
  level: 'gering' | 'leicht' | 'mittel' | 'erhoeht';
  label: string;
  clinicalHint: string;
} {
  if (phq9Score <= 4) {
    return {
      level: 'gering',
      label: 'Geringe Belastung (0–4 Pkt.)',
      clinicalHint: 'Stabile Ausgangslage. Behalte deine präventiven Erholungsinseln im Alltag bei.',
    };
  }
  if (phq9Score <= 9) {
    return {
      level: 'leicht',
      label: 'Leichte Erschöpfung (5–9 Pkt.)',
      clinicalHint: 'Spürbare Alltagsbelastung. Achte besonders auf Pausen, Schlafschutz und Entlastungsbudgets.',
    };
  }
  if (phq9Score <= 14) {
    return {
      level: 'mittel',
      label: 'Mittlere Belastung (10–14 Pkt.)',
      clinicalHint: 'Deutliche Pflegebelastung. Empfehlung: Sparflammen-Protokoll nutzen und Verlauf beim Hausarzt ansprechen.',
    };
  }
  return {
    level: 'erhoeht',
    label: 'Hohe Belastung (ab 15 Pkt.)',
    clinicalHint: 'Wichtiger Hinweis: Bitte nimm zeitnah ärztliche oder psychotherapeutische Unterstützung (z. B. 116 117) in Anspruch.',
  };
}

/**
 * Erzeugt den strukturierten 1-Seiten-Verlaufsbericht für das Arzt- oder Psychotherapiegespräch.
 */
export function generateCaregiverDoctorReportText(
  therapy: CaregiverTherapyState,
  reportDate: string = new Date().toLocaleDateString('de-DE')
): string {
  const allLessons = getAllCurriculumLessons();
  const completedSet = new Set(therapy.completedLessonIds);
  const completedCount = therapy.completedLessonIds.length;
  const latestCheckIn =
    therapy.checkIns.length > 0 ? therapy.checkIns[therapy.checkIns.length - 1] : null;
  const firstCheckIn = therapy.checkIns.length > 0 ? therapy.checkIns[0] : null;
  const classification = classifyPhq9LoadLevel(latestCheckIn ? latestCheckIn.phq9Score : 9);

  const completedWeeksSummary = CAREGIVER_KVT_CURRICULUM.map((week) => {
    const doneInWeek = week.lessons.filter((l) => completedSet.has(l.id)).length;
    const statusLabel =
      doneInWeek === week.lessons.length
        ? 'Vollständig absolviert'
        : doneInWeek > 0
        ? `In Bearbeitung (${doneInWeek}/${week.lessons.length} Einheiten)`
        : 'Geplant';
    return `  - Woche ${String(week.weekNumber).padStart(2, '0')}: ${week.title} [${statusLabel}]`;
  }).join('\n');

  const checkInLines =
    therapy.checkIns.length > 0
      ? therapy.checkIns
          .map(
            (ci, idx) =>
              `  ${idx + 1}. Messung vom ${ci.date}: PHQ-9-Orientierung = ${ci.phq9Score} / 27 Pkt. | Pflege-Stress-Skala = ${ci.stressScore} / 10`
          )
          .join('\n')
      : '  Noch keine Messpunkte erfasst.';

  const deltaLine =
    firstCheckIn && latestCheckIn && therapy.checkIns.length > 1
      ? `Veränderung seit Erstmessung (${firstCheckIn.date} -> ${latestCheckIn.date}): PHQ-9 ${
          latestCheckIn.phq9Score - firstCheckIn.phq9Score <= 0
            ? `${latestCheckIn.phq9Score - firstCheckIn.phq9Score}`
            : `+${latestCheckIn.phq9Score - firstCheckIn.phq9Score}`
        } Pkt. | Stress-Skala ${
          latestCheckIn.stressScore - firstCheckIn.stressScore <= 0
            ? `${latestCheckIn.stressScore - firstCheckIn.stressScore}`
            : `+${latestCheckIn.stressScore - firstCheckIn.stressScore}`
        } Pkt.`
      : 'Verlaufsvergleich ab dem zweiten Messpunkt verfügbar.';

  return [
    '==============================================================================',
    'ÄRZTLICHER VERLAUFSBERICHT · SELBSTFÜRSORGE PFLEGENDE ANGEHÖRIGE (KVT / DiGA)',
    '==============================================================================',
    `Erstellt am:            ${reportDate}`,
    `Programm-Status:        ${
      therapy.programStatus === 'completed'
        ? 'Abgeschlossen (12/12 Wochen)'
        : `Aktiv (Aktuelle Woche ${String(therapy.currentWeek).padStart(2, '0')} / 12)`
    }`,
    `Absolvierte Einheiten:  ${completedCount} von ${allLessons.length} KVT-Einheiten (5-Minuten-Module)`,
    `Freischaltcode:         ${therapy.activationCode || 'Eigenständige Präventions-/MVP-Nutzung'}`,
    `Methodische Grundlage:  Deterministischer 12-Wochen-KVT-Pfad (100 % ohne generative KI)`,
    '',
    '1. VALIDIERTER BELASTUNGSVERLAUF (PHQ-9-ORIENTIERUNG & PFLEGE-STRESS-SKALA)',
    '------------------------------------------------------------------------------',
    `Aktuelle Einstufung:    ${classification.label}`,
    `Klinischer Hinweis:     ${classification.clinicalHint}`,
    deltaLine,
    '',
    'Erfasste Messpunkte:',
    checkInLines,
    '',
    '2. ABSOLVIERTE THERAPIEWOCHEN & KVT-SCHWERPUNKTE (12-WOCHEN-CURRICULUM)',
    '------------------------------------------------------------------------------',
    completedWeeksSummary,
    '',
    '3. PERSÖNLICHER NOTFALL- & SCHUTZPLAN („GELBE AMPEL“)',
    '------------------------------------------------------------------------------',
    `Individuelle Frühwarnzeichen: ${therapy.personalEmergencyPlan.warningSigns}`,
    `Hinterlegte Vertrauensstelle: ${therapy.personalEmergencyPlan.safePerson}`,
    '',
    'Hinweis zur Zweckbestimmung (MDR / DiGA-Standard):',
    'Dieser Bericht dokumentiert den Selbstbeobachtungs- und Übungsverlauf einer pflegenden',
    'Bezugsperson zur Vorlage im Hausarzt-, Facharzt- oder Psychotherapiegespräch (z. B. im',
    'Rahmen von Prävention, Z73-Erschöpfungssyndrom oder Vorsorge-/Reha-Anträgen nach § 23/§ 40 SGB V).',
    '==============================================================================',
  ].join('\n');
}

/**
 * STRIKTE KI-FIREWALL (Regulatorische Sicherheit nach MDR & BfArM):
 * Prüft technisch, ob sich der Nutzer in der Medical-Device-Zone ('caregiver_therapy')
 * befindet und stellt sicher, dass keinerlei Therapie-Daten des Angehörigen in ein
 * KI-Kontext-Objekt gelangen können.
 */
export const FORBIDDEN_THERAPY_FIREWALL_KEYS = [
  'caregiverTherapy',
  'phq9Score',
  'stressScore',
  'completedLessonIds',
  'personalEmergencyPlan',
  'activationCode',
  'checkIns',
  'safetyGateStatus',
  'lessonJournalEntries',
] as const;

export function isMedicalDeviceZoneForTab(activeTab: string, kvtFocusPlayerActive: boolean = false): boolean {
  return activeTab === 'caregiver_therapy' || activeTab === 'selbstfuersorge' || kvtFocusPlayerActive;
}

export function verifyAiContextFirewall(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object') return true;
  const serialized = JSON.stringify(payload);
  for (const forbiddenKey of FORBIDDEN_THERAPY_FIREWALL_KEYS) {
    if (serialized.includes(`"${forbiddenKey}"`)) {
      return false;
    }
  }
  return true;
}

