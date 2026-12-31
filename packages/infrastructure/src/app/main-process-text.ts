import type { SupportedLocale } from '@pecie/schemas'

/** The few strings the main process shows itself, outside the interface window. */
export type MainProcessText = {
  splashLabel: string
  splashHint: string
  projectFilter: string
  templatePackFilter: string
  pluginPackFilter: string
  publisherKeyFilter: string
  /** Names of the versions an AI assistant leaves in the Timeline. */
  assistantBefore: string
  assistantChange: string
}

export const MAIN_PROCESS_TEXT: Record<SupportedLocale, MainProcessText> = {
  'it-IT': { splashLabel: 'Avvio di Pecie', splashHint: 'Caricamento dello spazio di lavoro…', projectFilter: 'Progetto Pecie', templatePackFilter: 'Pacchetto di modelli Pecie', pluginPackFilter: 'Plugin di Pecie', publisherKeyFilter: 'Chiave di un editore', assistantBefore: 'Prima delle modifiche dell’assistente IA', assistantChange: 'Assistente IA: {{title}}' },
  'en-US': { splashLabel: 'Pecie is starting', splashHint: 'Loading workspace…', projectFilter: 'Pecie project', templatePackFilter: 'Pecie template pack', pluginPackFilter: 'Pecie plugin', publisherKeyFilter: 'Publisher key', assistantBefore: 'Before the AI assistant’s changes', assistantChange: 'AI assistant: {{title}}' },
  'de-DE': { splashLabel: 'Pecie wird gestartet', splashHint: 'Arbeitsbereich wird geladen…', projectFilter: 'Pecie-Projekt', templatePackFilter: 'Pecie-Vorlagenpaket', pluginPackFilter: 'Pecie-Plugin', publisherKeyFilter: 'Schlüssel eines Herausgebers', assistantBefore: 'Vor den Änderungen des KI-Assistenten', assistantChange: 'KI-Assistent: {{title}}' },
  'es-ES': { splashLabel: 'Iniciando Pecie', splashHint: 'Cargando el espacio de trabajo…', projectFilter: 'Proyecto de Pecie', templatePackFilter: 'Paquete de plantillas de Pecie', pluginPackFilter: 'Plugin de Pecie', publisherKeyFilter: 'Clave de un editor', assistantBefore: 'Antes de los cambios del asistente de IA', assistantChange: 'Asistente de IA: {{title}}' },
  'fr-FR': { splashLabel: 'Démarrage de Pecie', splashHint: 'Chargement de l’espace de travail…', projectFilter: 'Projet Pecie', templatePackFilter: 'Pack de modèles Pecie', pluginPackFilter: 'Extension Pecie', publisherKeyFilter: 'Clé d’un éditeur', assistantBefore: 'Avant les modifications de l’assistant IA', assistantChange: 'Assistant IA : {{title}}' },
  'nl-NL': { splashLabel: 'Pecie wordt gestart', splashHint: 'Werkruimte laden…', projectFilter: 'Pecie-project', templatePackFilter: 'Pecie-sjabloonpakket', pluginPackFilter: 'Pecie-plug-in', publisherKeyFilter: 'Sleutel van een uitgever', assistantBefore: 'Voor de wijzigingen van de AI-assistent', assistantChange: 'AI-assistent: {{title}}' },
  'pl-PL': { splashLabel: 'Uruchamianie Pecie', splashHint: 'Wczytywanie obszaru roboczego…', projectFilter: 'Projekt Pecie', templatePackFilter: 'Pakiet szablonów Pecie', pluginPackFilter: 'Wtyczka Pecie', publisherKeyFilter: 'Klucz wydawcy', assistantBefore: 'Przed zmianami asystenta AI', assistantChange: 'Asystent AI: {{title}}' },
  'pt-PT': { splashLabel: 'A iniciar o Pecie', splashHint: 'A carregar o espaço de trabalho…', projectFilter: 'Projeto Pecie', templatePackFilter: 'Pacote de modelos Pecie', pluginPackFilter: 'Plugin do Pecie', publisherKeyFilter: 'Chave de um editor', assistantBefore: 'Antes das alterações do assistente de IA', assistantChange: 'Assistente de IA: {{title}}' }
}

export function mainProcessText(locale: SupportedLocale): MainProcessText {
  return MAIN_PROCESS_TEXT[locale] ?? MAIN_PROCESS_TEXT['en-US']
}
