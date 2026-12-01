import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '@/services/http';
import { useTranslation } from '@/hooks/useTranslation';

// One catalogue supplies the public defaults, editor labels and both languages.
export const siteFields = [
  ['Accueil', 'homeEyebrow', 'Sur-titre', 'HALLAM · DATA & PEOPLE', 'HALLAM · DONNEES & TALENTS'],
  ['Accueil', 'homeTitle', 'Titre principal', 'Product ambition.', 'Le produit avance.'],
  ['Accueil', 'homeAccent', 'Titre en italique', 'Powered by people.', 'Avec les bonnes personnes.'],
  ['Accueil', 'homeBody', 'Introduction', 'Hallam Station brings together people with an interest in product data promotion. Explore our activity, discover the roles on offer and find your way to contribute.', 'Hallam Station réunit des talents autour de la promotion des données produit. Découvrez notre activité, les missions proposées et la manière dont vous pouvez y contribuer.'],
  ['Accueil', 'homeButton', 'Bouton vers les offres', 'Explore careers', 'Découvrir les offres'],
  ['Accueil', 'homeSecondary', 'Bouton vers la plateforme', 'Access the platform', 'Accéder à la plateforme'],
  ['Accueil', 'homeImage', 'Image — URL HTTPS ou /images/', '/images/hallam-brand-card.jpg', '/images/hallam-brand-card.jpg'],
  ['Activité', 'aboutEyebrow', 'Sur-titre', 'WHAT WE DO', 'NOTRE ACTIVITÉ'],
  ['Activité', 'aboutTitle', 'Titre', 'Bring clarity to product data promotion.', 'Donner du sens à la promotion des données produit.'],
  ['Activité', 'aboutBody', 'Présentation', 'Behind a product is a story worth presenting clearly. Hallam Station focuses on organised promotional activity, accurate information and professional communication around products and merchants.', 'Derrière un produit, il y a des informations à rendre claires et une présentation à soigner. Hallam Station s’intéresse à la visibilité des produits, à l’organisation des activités de promotion et à la qualité des échanges autour des marchands.'],
  ['Activité', 'aboutDetail', 'Complément', 'Our public website introduces our activity and recruitment opportunities. Our platform gives registered users access to their workspace.', 'Notre site public présente notre activité et nos opportunités de recrutement. La plateforme permet aux utilisateurs inscrits d’accéder à leur espace de travail.'],
  ['Activité', 'valueOneTitle', 'Pilier 1 — titre', 'Understand the product.', 'Comprendre le produit.'],
  ['Activité', 'valueOneBody', 'Pilier 1 — texte', 'Read the brief, check the information provided and pay attention to the details that make a presentation useful.', 'Lire les instructions, examiner les informations disponibles et prêter attention aux détails qui rendent une présentation utile.'],
  ['Activité', 'valueTwoTitle', 'Pilier 2 — titre', 'Communicate with care.', 'Communiquer avec soin.'],
  ['Activité', 'valueTwoBody', 'Pilier 2 — texte', 'Use clear language, follow the agreed guidelines and build professional exchanges around the task.', 'Employer un langage clair, suivre les consignes convenues et entretenir des échanges professionnels autour de la mission.'],
  ['Activité', 'valueThreeTitle', 'Pilier 3 — titre', 'Make the work count.', 'Assurer un suivi rigoureux.'],
  ['Activité', 'valueThreeBody', 'Pilier 3 — texte', 'Keep activity organised, share relevant feedback and follow up on the work entrusted to you.', 'Organiser les activités, transmettre les observations utiles et suivre les tâches qui vous sont confiées.'],
  ['Entreprise', 'companyEyebrow', 'Sur-titre', 'A CLEARER CONNECTION', 'FAISONS CONNAISSANCE'],
  ['Entreprise', 'companyTitle', 'Titre', 'Start with a conversation.', 'Tout commence par un échange.'],
  ['Entreprise', 'companyBody', 'Texte', 'Want to understand a role or discuss your experience? Contact our recruitment team with the title of the opportunity that interests you. For an application, use the dedicated form so your information stays attached to the right role.', 'Vous souhaitez comprendre un poste ou présenter votre expérience ? Contactez notre équipe de recrutement en indiquant l’offre qui vous intéresse. Pour candidater, utilisez le formulaire dédié afin que vos informations restent associées au bon poste.'],
  ['Entreprise', 'companySignature', 'Signature', 'Product data promotion. Professional communication. People who care.', 'Promotion de donnees produit. Communication professionnelle. Talents engagés.'],
  ['Carrières', 'careersEyebrow', 'Sur-titre', 'CAREERS AT HALLAM', 'CARRIÈRES CHEZ HALLAM'],
  ['Carrières', 'careersTitle', 'Titre principal', 'Your next chapter.', 'Votre prochain chapitre.'],
  ['Carrières', 'careersAccent', 'Titre en italique', 'Starts with you.', 'Commence ici.'],
  ['Carrières', 'careersBody', 'Introduction', 'Your curiosity, attention to detail and ability to communicate can make a difference. Explore the roles, understand what is expected and tell us what you would bring.', 'Votre curiosité, votre sens du détail et votre capacité à communiquer peuvent faire la différence. Explorez les postes, découvrez les attentes et présentez ce que vous pourriez apporter.'],
  ['Carrières', 'careersButton', 'Bouton vers les offres', 'Find your role', 'Trouver mon poste'],
  ['Carrières', 'careersSecondary', 'Bouton contact RH', 'Talk to recruitment', 'Contacter le recrutement'],
  ['Carrières', 'careersImage', 'Image — URL HTTPS ou /images/', '/images/hallam-brand-card.jpg', '/images/hallam-brand-card.jpg'],
  ['Carrières', 'introEyebrow', 'Présentation — sur-titre', 'THE WAY WE WORK', 'NOTRE ÉTAT D’ESPRIT'],
  ['Carrières', 'introTitle', 'Présentation — titre', 'Curiosity meets commitment.', 'De la curiosité à l’engagement.'],
  ['Carrières', 'introBody', 'Présentation — texte', 'You do not need a perfect story to start a conversation. Describe your relevant experience, the way you approach a task and what you want to learn. Read each offer carefully: the requirements and conditions belong to that specific role.', 'Vous n’avez pas besoin d’un parcours parfait pour engager la conversation. Décrivez votre expérience pertinente, votre manière d’aborder une tâche et ce que vous souhaitez apprendre. Lisez chaque offre attentivement : les compétences et les conditions dépendent du poste concerné.'],
  ['Offres', 'jobsEyebrow', 'Sur-titre', 'FIND YOUR NEXT CHAPTER', 'TROUVEZ VOTRE PROCHAIN CHAPITRE'],
  ['Offres', 'jobsTitle', 'Titre', 'Open opportunities', 'Nos offres ouvertes'],
  ['Offres', 'jobsBody', 'Présentation accueil', 'Explore the opportunities currently published by our recruitment team. Each offer describes its own responsibilities and conditions.', 'Découvrez les opportunités actuellement publiées par notre équipe de recrutement. Chaque offre précise ses missions et ses conditions.'],
  ['Offres', 'jobsButton', 'Bouton toutes les offres', 'View all opportunities', 'Voir toutes les offres'],
  ['Recrutement', 'processEyebrow', 'Sur-titre', 'YOUR APPLICATION, STEP BY STEP', 'VOTRE CANDIDATURE, ÉTAPE PAR ÉTAPE'],
  ['Recrutement', 'processTitle', 'Titre', 'A clear way to get started.', 'Un parcours clair pour commencer.'],
  ['Recrutement', 'processBody', 'Introduction', 'The role description is your starting point. Any additional selection steps and the terms of engagement should be discussed before work begins.', 'La description du poste est votre point de départ. Les éventuelles étapes de sélection et les conditions de collaboration sont à clarifier avant de commencer.'],
  ['Recrutement', 'stepOneTitle', 'Étape 1 — titre', 'Explore the role', 'Découvrez le poste'],
  ['Recrutement', 'stepOneBody', 'Étape 1 — texte', 'Read the responsibilities, eligibility and working conditions. Ask us about anything that needs clarification.', 'Consultez les missions, les critères et les conditions. Contactez-nous si un point nécessite une précision.'],
  ['Recrutement', 'stepTwoTitle', 'Étape 2 — titre', 'Introduce yourself', 'Présentez votre parcours'],
  ['Recrutement', 'stepTwoBody', 'Étape 2 — texte', 'Complete the application form with your experience and availability. Attach a PDF CV if you wish, then keep your private reference.', 'Remplissez le formulaire avec votre expérience et vos disponibilités. Joignez un CV PDF si vous le souhaitez, puis conservez votre référence personnelle.'],
  ['Recrutement', 'stepThreeTitle', 'Étape 3 — titre', 'Discuss the next step', 'Échangez sur la suite'],
  ['Recrutement', 'stepThreeBody', 'Étape 3 — texte', 'The recruitment team reviews the information provided and contacts candidates about any follow-up. Submitting an application does not guarantee an offer.', 'L’équipe de recrutement examine les informations transmises et contacte les candidats pour les suites éventuelles. Une candidature ne garantit pas une proposition de poste.'],
  ['FAQ', 'faqEyebrow', 'Sur-titre', 'QUESTIONS & ANSWERS', 'QUESTIONS & RÉPONSES'],
  ['FAQ', 'faqTitle', 'Titre de la FAQ', 'Before you apply.', 'Avant de postuler.'],
  ['FAQ', 'faqOneQuestion', 'Question 1', 'Which experience should I highlight?', 'Quelle expérience mettre en avant ?'],
  ['FAQ', 'faqOneAnswer', 'Réponse 1', 'Focus on the requirements in the offer. Examples from customer service, communication, sales support or organised administrative work may help explain your approach when relevant to the role.', 'Appuyez-vous sur les compétences demandées dans l’offre. Des exemples en relation client, communication, accompagnement commercial ou organisation administrative peuvent illustrer votre approche lorsqu’ils sont pertinents pour le poste.'],
  ['FAQ', 'faqTwoQuestion', 'Question 2', 'Do I need to attach a CV?', 'Le CV est-il obligatoire ?'],
  ['FAQ', 'faqTwoAnswer', 'Réponse 2', 'The current application form accepts an optional PDF CV of up to 2 MB. Complete the required experience and availability fields even when attaching a CV.', 'Le formulaire actuel accepte un CV facultatif au format PDF, de 2 Mo maximum. Complétez les champs obligatoires sur votre expérience et vos disponibilités, même si vous joignez un CV.'],
  ['FAQ', 'faqThreeQuestion', 'Question 3', 'Where can I find the working conditions?', 'Où trouver les conditions du poste ?'],
  ['FAQ', 'faqThreeAnswer', 'Réponse 3', 'Consult the offer for the location, schedule, type of engagement and compensation information. If a detail remains to be agreed, discuss it with recruitment before accepting or starting work.', 'Consultez l’offre pour le lieu, les horaires, le type de collaboration et les informations sur la rémunération. Si un élément reste à convenir, clarifiez-le avec le recrutement avant d’accepter ou de commencer.'],
  ['FAQ', 'faqFourQuestion', 'Question 4', 'How can I follow up?', 'Comment suivre ma candidature ?'],
  ['FAQ', 'faqFourAnswer', 'Réponse 4', 'Keep the private reference displayed after submission. Use the application status link on the confirmation page, or email hr@hallam.services with that reference. Keep it confidential.', 'Conservez la référence personnelle affichée après l’envoi. Utilisez le lien de suivi de la page de confirmation ou écrivez à hr@hallam.services avec cette référence. Gardez-la confidentielle.'],
  ['À propos', 'aboutCompanyTitle', 'Titre de la présentation', 'About Hallam Station.', 'À propos de Hallam Station.'],
  ['À propos', 'aboutCompanyBody', 'Présentation de votre entreprise', 'Hallam Station is a workspace focused on product data promotion and professional communication. Our website presents our activity and recruitment opportunities.', 'Hallam Station est un espace de travail consacré à la promotion des données produit et à la communication professionnelle. Notre site présente notre activité et nos opportunités de recrutement.'],
  ['Contact et adresse', 'contactEmail', 'Email public (les candidatures restent envoyées aux RH)', 'hr@hallam.services', 'hr@hallam.services'],
  ['Contact et adresse', 'contactAddress', 'Adresse postale — facultative', '12 East Clifford Place, Bronx, NY 10453, United States\n5th floor, office 10', '12 East Clifford Place, Bronx, NY 10453, États-Unis\n5e étage, bureau 10'],
  ['Contact et adresse', 'contactPhone', 'Téléphone public — facultatif', '', ''],
  ['Pied de page', 'footerAboutLabel', 'Lien vers la présentation', 'About us', 'À propos'],
  ['Pied de page', 'footerContactLabel', 'Lien vers les coordonnées', 'Contact', 'Contact'],
  ['Pied de page', 'footerCareersLabel', 'Lien vers les offres', 'Careers', 'Carrières'],
  ['Pied de page', 'footerPrivacyLabel', 'Lien de confidentialité', 'Applicant privacy', 'Confidentialité des candidatures'],
  ['Pied de page', 'footerTermsLabel', 'Lien vers les conditions', 'Terms', 'Conditions'],
  ['Pied de page', 'footerEyebrow', 'Sur-titre', 'THE NEXT CHAPTER STARTS WITH YOU', 'LE PROCHAIN CHAPITRE COMMENCE AVEC VOUS'],
  ['Pied de page', 'footerTitle', 'Invitation', 'Let’s move', 'Avançons'],
  ['Pied de page', 'footerAccent', 'Invitation en italique', 'forward.', 'ensemble.'],
  ['Pied de page', 'footerBody', 'Signature', 'Product data promotion. Human connections.', 'Promotion de donnees produit. Relations humaines.'],
] as const;
export type SiteKey = typeof siteFields[number][1];
export type SiteContent = { en: Record<string, string>; fr: Record<string, string> };
export type SiteContentState = { revision: number; draft: SiteContent; published: SiteContent; publishedAt: string | null };
export const defaultSiteContent: SiteContent = {
  en: Object.fromEntries(siteFields.map(([, key,, en]) => [key, en])),
  fr: Object.fromEntries(siteFields.map(([, key,,, fr]) => [key, fr])),
};
export const siteContentApi = {
  public: () => apiFetch('/careers/site-content', { skipAuth: true }) as Promise<{ content: SiteContent }>,
  admin: () => apiFetch('/careers/admin/site-content', { admin: true }) as Promise<SiteContentState>,
  save: (revision: number, content: SiteContent, publish: boolean) => apiFetch('/careers/admin/site-content', { admin: true, method: 'PUT', body: JSON.stringify({ revision, content, publish }) }) as Promise<SiteContentState>,
};
const ContentContext = createContext<SiteContent>(defaultSiteContent);
const LanguageContext = createContext<'fr' | 'en' | undefined>(undefined);
export function SiteContentProvider({ children, value, language }: { children: ReactNode; value?: SiteContent; language?: 'fr' | 'en' }) {
  const [content, setContent] = useState(defaultSiteContent);
  useEffect(() => {
    if (value) return;
    let active = true;
    siteContentApi.public().then(result => { if (active && result?.content?.en && result.content.fr) setContent(result.content); }).catch(() => { /* Bundled editorial remains readable if the API is unavailable. */ });
    return () => { active = false; };
  }, [value]);
  return <LanguageContext.Provider value={language}><ContentContext.Provider value={value || content}>{children}</ContentContext.Provider></LanguageContext.Provider>;
}
export function useSiteText(language?: 'fr' | 'en') {
  const { lang } = useTranslation();
  const content = useContext(ContentContext);
  const previewLanguage = useContext(LanguageContext);
  const locale = language || previewLanguage || (lang === 'fr' ? 'fr' : 'en');
  return (key: SiteKey) => content[locale]?.[key] || defaultSiteContent[locale][key];
}
