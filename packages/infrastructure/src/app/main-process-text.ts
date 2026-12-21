import type { SupportedLocale } from '@pecie/schemas'

/** The few strings the main process shows itself, outside the interface window. */
export type MainProcessText = {
  splashLabel: string
  splashHint: string
  projectFilter: string
  templatePackFilter: string
  pluginPackFilter: string
  publisherKeyFilter: string
}

export const MAIN_PROCESS_TEXT: Record<SupportedLocale, MainProcessText> = {
  'it-IT': { splashLabel: 'Avvio di Pecie', splashHint: 'Caricamento dello spazio di lavoro…', projectFilter: 'Progetto Pecie', templatePackFilter: 'Pacchetto di modelli Pecie', pluginPackFilter: 'Plugin di Pecie', publisherKeyFilter: 'Chiave di un editore' },
  'en-US': { splashLabel: 'Pecie is starting', splashHint: 'Loading workspace…', projectFilter: 'Pecie project', templatePackFilter: 'Pecie template pack', pluginPackFilter: 'Pecie plugin', publisherKeyFilter: 'Publisher key' },
  'de-DE': { splashLabel: 'Pecie wird gestartet', splashHint: 'Arbeitsbereich wird geladen…', projectFilter: 'Pecie-Projekt', templatePackFilter: 'Pecie-Vorlagenpaket', pluginPackFilter: 'Pecie-Plugin', publisherKeyFilter: 'Schlüssel eines Herausgebers' },
  'es-ES': { splashLabel: 'Iniciando Pecie', splashHint: 'Cargando el espacio de trabajo…', projectFilter: 'Proyecto de Pecie', templatePackFilter: 'Paquete de plantillas de Pecie', pluginPackFilter: 'Plugin de Pecie', publisherKeyFilter: 'Clave de un editor' },
  'fr-FR': { splashLabel: 'Démarrage de Pecie', splashHint: 'Chargement de l’espace de travail…', projectFilter: 'Projet Pecie', templatePackFilter: 'Pack de modèles Pecie', pluginPackFilter: 'Extension Pecie', publisherKeyFilter: 'Clé d’un éditeur' },
  'nl-NL': { splashLabel: 'Pecie wordt gestart', splashHint: 'Werkruimte laden…', projectFilter: 'Pecie-project', templatePackFilter: 'Pecie-sjabloonpakket', pluginPackFilter: 'Pecie-plug-in', publisherKeyFilter: 'Sleutel van een uitgever' },
  'pl-PL': { splashLabel: 'Uruchamianie Pecie', splashHint: 'Wczytywanie obszaru roboczego…', projectFilter: 'Projekt Pecie', templatePackFilter: 'Pakiet szablonów Pecie', pluginPackFilter: 'Wtyczka Pecie', publisherKeyFilter: 'Klucz wydawcy' },
  'pt-PT': { splashLabel: 'A iniciar o Pecie', splashHint: 'A carregar o espaço de trabalho…', projectFilter: 'Projeto Pecie', templatePackFilter: 'Pacote de modelos Pecie', pluginPackFilter: 'Plugin do Pecie', publisherKeyFilter: 'Chave de um editor' }
}

export function mainProcessText(locale: SupportedLocale): MainProcessText {
  return MAIN_PROCESS_TEXT[locale] ?? MAIN_PROCESS_TEXT['en-US']
}
