import { useTranslation } from '@/hooks/useTranslation';

const messages: Record<string, readonly [string, string]> = {
  'Access approved. Copy your training access code, then use it to open your mentor’s account.': ['Access approved. Copy your training access code, then use it to open your mentor’s account.', 'Accès approuvé. Copiez votre code de formation puis utilisez-le pour ouvrir le compte de votre mentor.'],
  'Copy access code': ['Copy access code', 'Copier le code d’accès'],
  'Enter training account': ['Enter training account', 'Accéder au compte de formation'],
  'Code unavailable': ['Code unavailable', 'Code indisponible'],
  'Training account access': ['Training account access', 'Accès au compte de formation'],
  'Use the access code issued after your mentor approved your request.': ['Use the access code issued after your mentor approved your request.', 'Utilisez le code généré après l’approbation de votre demande par le mentor.'],
  'Training access code': ['Training access code', 'Code d’accès à la formation'],
  'The training access code could not be accepted.': ['The training access code could not be accepted.', 'Le code d’accès à la formation est invalide ou révoqué.'],
  'Checking code…': ['Checking code…', 'Vérification du code…'],
  'Connect to training account': ['Connect to training account', 'Se connecter au compte de formation'],
  'Your personal account remains separate. Training access may end at any time.': ['Your personal account remains separate. Training access may end at any time.', 'Votre compte personnel reste séparé. Cet accès peut être révoqué à tout moment.'],
  "Your mentor training is active. Your personal account remains available while the training is in progress.": ["Your mentor training is active. Your personal account remains available while the training is in progress.", "Tu formación con mentor está activa. Tu cuenta personal sigue disponible mientras la formación está en curso."],
  "Return to my mentor account": ["Return to my mentor account", "Volver a la cuenta de mi mentor"],
  "Return to my main account": ["Return to my main account", "Volver a mi cuenta principal"],
  'Global mentor payout destinations': ['Global mentor payout destinations', 'Destinos globales de retiro de mentores'],
  'These destinations are copied to every mentor training account and cannot be edited by users.': ['These destinations are copied to every mentor training account and cannot be edited by users.', 'Estos destinos se copian en todas las cuentas de formación y los usuarios no pueden editarlos.'],
  'Save global destination': ['Save global destination', 'Guardar destino global'],
  'Mentor withdrawal destinations are managed by the training team.': ['Mentor withdrawal destinations are managed by the training team.', 'El equipo de formación gestiona los destinos de retiro del mentor.'],
  "Ma formation": [
    "My training",
    "Mi formación"
  ],
  "Accéder au compte de mon mentor": [
    "Access my mentor’s account",
    "Acceder a la cuenta de mi mentor"
  ],
  "Clôturer ma formation": [
    "Complete my training",
    "Finalizar mi formación"
  ],
  "Chargement…": [
    "Loading…",
    "Cargando…"
  ],
  "Les formations ne sont pas encore disponibles.": [
    "Training is not available yet.",
    "La formación aún no está disponible."
  ],
  "Votre formation est clôturée. Vous avez retrouvé votre compte personnel.": [
    "Your training is complete. You are back in your personal account.",
    "Tu formación ha finalizado. Has vuelto a tu cuenta personal."
  ],
  "Votre mentor": [
    "Your mentor",
    "Tu mentor"
  ],
  "Mentor sélectionné": [
    "Selected mentor",
    "Mentor seleccionado"
  ],
  "En attente": [
    "Pending",
    "Pendiente"
  ],
  "Demande d’accès en cours": [
    "Access request pending",
    "Solicitud de acceso pendiente"
  ],
  "Votre demande a bien été transmise. Patientez pendant que votre mentor autorise l’accès à son compte. Vous pourrez commencer votre formation dès son accord.": [
    "Your request has been sent. Please wait for your mentor to authorize access to their account. You can start your training as soon as access is granted.",
    "Tu solicitud ha sido enviada. Espera a que tu mentor autorice el acceso a su cuenta. Podrás comenzar tu formación en cuanto se apruebe."
  ],
  "Actualiser le statut": [
    "Refresh status",
    "Actualizar estado"
  ],
  "Veuillez patienter…": [
    "Please wait…",
    "Espera un momento…"
  ],
  "Annuler la demande": [
    "Cancel request",
    "Cancelar solicitud"
  ],
  "Vous avez choisi le mauvais mentor ? Annulez votre demande pour revenir à la liste et en sélectionner un autre.": [
    "Selected the wrong mentor? Cancel your request to return to the list and choose another.",
    "¿Has elegido al mentor equivocado? Cancela tu solicitud para volver a la lista y elegir otro."
  ],
  "Accès autorisé. Votre compte personnel sera remplacé à l’écran par le compte de formation.": [
    "Access granted. Continue to open your mentor’s training account.",
    "Acceso autorizado. Continúa para abrir la cuenta de formación de tu mentor."
  ],
  "Accéder": [
    "Enter account",
    "Acceder"
  ],
  "Vous utilisez le compte de votre mentor. Les destinations de retrait sont configurées pour votre formation.": [
    "You are using your mentor’s account. Withdrawal destinations have been set up for your training.",
    "Estás usando la cuenta de tu mentor. Los destinos de retiro están configurados para tu formación."
  ],
  "Après le retrait de la totalité du solde et le traitement des opérations, vous pouvez clôturer votre formation. Cette action est définitive.": [
    "Once the full balance has been withdrawn and all operations are settled, you can complete your training. This action is final.",
    "Cuando se haya retirado todo el saldo y se hayan procesado las operaciones, podrás finalizar tu formación. Esta acción es definitiva."
  ],
  "Clôturer définitivement la formation et revenir à votre compte personnel ?": [
    "Complete your training permanently and return to your personal account?",
    "¿Finalizar la formación definitivamente y volver a tu cuenta personal?"
  ],
  "Aucun mentor disponible pour le moment.": [
    "No mentors are available at the moment.",
    "No hay mentores disponibles por el momento."
  ],
  "Compte actuellement occupé": [
    "Account currently occupied",
    "Cuenta actualmente ocupada"
  ],
  "Compte disponible": [
    "Account available",
    "Cuenta disponible"
  ],
  "Demander l’accès": [
    "Request access",
    "Solicitar acceso"
  ],
  "Impossible de traiter la demande": [
    "Unable to process the request",
    "No se puede procesar la solicitud"
  ],
  "Impossible d’annuler la demande.": [
    "Unable to cancel the request.",
    "No se puede cancelar la solicitud."
  ],
  "Mentors et formations": [
    "Mentors and training",
    "Mentores y formación"
  ],
  "Mentor training activé": [
    "Mentor training enabled",
    "Formación con mentor activada"
  ],
  "Mentor training désactivé": [
    "Mentor training disabled",
    "Formación con mentor desactivada"
  ],
  " — cliquer pour changer": [
    " — click to change",
    " — pulsa para cambiar"
  ],
  "Modifier le mentor": [
    "Edit mentor",
    "Editar mentor"
  ],
  "Ajouter un compte mentor": [
    "Add mentor account",
    "Añadir cuenta de mentor"
  ],
  "Nom": [
    "Name",
    "Nombre"
  ],
  "Expérience (années)": [
    "Experience (years)",
    "Experiencia (años)"
  ],
  "Note (étoiles sur 5)": [
    "Rating (out of 5 stars)",
    "Valoración (sobre 5 estrellas)"
  ],
  "Pays": [
    "Country",
    "País"
  ],
  "Type de compte ": [
    "Account type ",
    "Tipo de cuenta "
  ],
  "Formation": [
    "Training",
    "Formación"
  ],
  "Principal": [
    "Main",
    "Principal"
  ],
  "Visible dans le catalogue": [
    "Visible in catalog",
    "Visible en el catálogo"
  ],
  "Enregistrer": [
    "Save",
    "Guardar"
  ],
  "Annuler": [
    "Cancel",
    "Cancelar"
  ],
  "Occupé": [
    "Occupied",
    "Ocupada"
  ],
  "Disponible": [
    "Available",
    "Disponible"
  ],
  "Visible": [
    "Visible",
    "Visible"
  ],
  "Masqué": [
    "Hidden",
    "Oculto"
  ],
  "Modifier": [
    "Edit",
    "Editar"
  ],
  "Destinations de retrait": [
    "Withdrawal destinations",
    "Destinos de retiro"
  ],
  "Finances et campagnes": [
    "Finances and campaigns",
    "Finanzas y campañas"
  ],
  "Destinations — ": [
    "Destinations — ",
    "Destinos — "
  ],
  "Supprimer cette destination ?": [
    "Delete this destination?",
    "¿Eliminar este destino?"
  ],
  "Supprimer": [
    "Delete",
    "Eliminar"
  ],
  "Libellé": [
    "Label",
    "Etiqueta"
  ],
  "Devise": [
    "Currency",
    "Moneda"
  ],
  "Réseau": [
    "Network",
    "Red"
  ],
  "Adresse wallet": [
    "Wallet address",
    "Dirección de la billetera"
  ],
  "Ajouter la destination": [
    "Add destination",
    "Añadir destino"
  ],
  "Fermer": [
    "Close",
    "Cerrar"
  ],
  "Demandes et formations": [
    "Requests and training",
    "Solicitudes y formación"
  ],
  "Actualiser": [
    "Refresh",
    "Actualizar"
  ],
  "Aucune demande.": [
    "No requests yet.",
    "Aún no hay solicitudes."
  ],
  "Autorisé": [
    "Authorized",
    "Autorizado"
  ],
  "En formation": [
    "Training in progress",
    "En formación"
  ],
  "Refusé": [
    "Declined",
    "Rechazado"
  ],
  "Clôturé — opérations à résoudre": [
    "Closed — operations to resolve",
    "Cerrada — operaciones pendientes"
  ],
  "Terminé — compte réinitialisé": [
    "Completed — account reset",
    "Finalizada — cuenta restablecida"
  ],
  "Approuver": [
    "Approve",
    "Aprobar"
  ],
  "Refuser": [
    "Decline",
    "Rechazar"
  ],
  "Clôturer définitivement cette formation et retirer immédiatement l’accès de l’élève ?": [
    "Permanently close this training and immediately revoke the student’s access?",
    "¿Cerrar definitivamente esta formación y revocar el acceso del alumno?"
  ],
  "Clôturer la formation": [
    "Revoke training access",
    "Cerrar formación"
  ],
  "Traiter les opérations restantes": [
    "Resolve remaining operations",
    "Resolver operaciones pendientes"
  ],
  "Réinitialiser après résolution": [
    "Reset after resolution",
    "Restablecer tras la resolución"
  ],
  "Action impossible": [
    "Unable to complete this action",
    "No se puede completar esta acción"
  ],
  "an(s) d’expérience": [
    "years of experience",
    "años de experiencia"
  ],
  "filleul(s)": [
    "mentees",
    "alumnos"
  ],
  "Compte": [
    "Account",
    "Cuenta"
  ],
  "formation": [
    "training",
    "formación"
  ],
  "principal": [
    "main",
    "principal"
  ],
  "Vérification de votre accès à la formation…": [
    "Checking your training access…",
    "Verificando tu acceso a la formación…"
  ],
  "Une connexion est nécessaire pour continuer.": [
    "An internet connection is required to continue.",
    "Se necesita una conexión a internet para continuar."
  ],
  "Profile": [
    "Profile",
    "Perfil"
  ],
  "Settings": [
    "Settings",
    "Ajustes"
  ],
  "Logout": [
    "Log out",
    "Cerrar sesión"
  ],
  "Account": [
    "Account",
    "Cuenta"
  ],
  "Dashboard": [
    "Dashboard",
    "Panel"
  ],
  "Campaign Center": [
    "Campaign Center",
    "Centro de campañas"
  ],
  "Records": [
    "Records",
    "Historial"
  ],
  "Wallet": [
    "Wallet",
    "Billetera"
  ],
  "Statistics": [
    "Statistics",
    "Estadísticas"
  ],
  "Notifications": [
    "Notifications",
    "Notificaciones"
  ],
  "Clear all": [
    "Clear all",
    "Borrar todo"
  ],
  "No notifications": [
    "No notifications",
    "Sin notificaciones"
  ]
};

export function useTrainingCopy() {
  const { lang } = useTranslation();
  return (message: string) => {
    const localized = codeMessages[message];
    if (localized) return lang === 'fr' ? localized[0] : lang === 'es' ? localized[1] : message;
    const entry = messages[message];
    if (!entry) return message;
    if (lang === 'fr') return frenchNavigation[message] || message;
    return entry[lang === 'es' ? 1 : 0];
  };
}

const codeMessages: Record<string, [string, string]> = {
  'Start my training': ['Commencer ma formation', 'Comenzar mi formación'],
  'Continue my training': ['Continuer ma formation', 'Continuar mi formación'],
  'Awaiting mentor approval': ['En attente de l’accord du mentor', 'Esperando la aprobación del mentor'],
  'Training sign-in': ['Connexion à la formation', 'Inicio de sesión de formación'],
  'Access approved. Copy your training access code, then use it to open your mentor’s account.': ['Accès autorisé. Copiez votre code de formation pour vous connecter au compte de votre mentor.', 'Acceso autorizado. Copia tu código de formación para conectarte a la cuenta de tu mentor.'],
  'Copy access code': ['Copier le code', 'Copiar código'],
  'Enter training account': ['Accéder à la formation', 'Acceder a la formación'],
  'Code unavailable': ['Code indisponible', 'Código no disponible'],
  'Training account access': ['Connexion au compte de formation', 'Conexión a la cuenta de formación'],
  'Use the access code issued after your mentor approved your request.': ['Saisissez le code reçu après autorisation de votre mentor.', 'Introduce el código recibido tras la autorización de tu mentor.'],
  'Training access code': ['Code de formation', 'Código de formación'],
  'The training access code could not be accepted.': ['Code invalide ou révoqué.', 'Código inválido o revocado.'],
  'Checking code…': ['Vérification…', 'Verificando…'],
  'Connect to training account': ['Se connecter à la formation', 'Conectarse a la formación'],
  'Your personal account remains separate. Training access may end at any time.': ['Votre compte personnel reste séparé. Cet accès peut être révoqué à tout moment.', 'Tu cuenta personal permanece separada. Este acceso puede revocarse en cualquier momento.'],
  'Return to my main account': ['Retour à mon compte personnel', 'Volver a mi cuenta personal'],
  'Return to my mentor account': ['Reprendre ma formation', 'Continuar mi formación'],
  'Your mentor training is active. Your personal account remains available while the training is in progress.': ['Votre formation est en cours. Copiez le code ci-dessous pour la reprendre.', 'Tu formación está en curso. Copia el código para continuar.'],
};

const frenchNavigation: Record<string, string> = {
  "Start my training": "Commencer ma formation",
  "Continue my training": "Continuer ma formation",
  'Global mentor payout destinations': 'Destinations globales de retrait des mentors',
  'These destinations are copied to every mentor training account and cannot be edited by users.': 'Ces destinations sont copiées sur tous les comptes de formation et ne peuvent pas être modifiées par les utilisateurs.',
  'Save global destination': 'Enregistrer la destination globale',
  'Mentor withdrawal destinations are managed by the training team.': 'Les destinations de retrait du mentor sont gérées par l’équipe de formation.',
  Profile: 'Profil', Settings: 'Paramètres', Logout: 'Déconnexion', Account: 'Compte',
  Dashboard: 'Tableau de bord', 'Campaign Center': 'Centre de campagnes', Records: 'Historique',
  Wallet: 'Portefeuille', Statistics: 'Statistiques', Notifications: 'Notifications',
  'Clear all': 'Tout effacer', 'No notifications': 'Aucune notification',
};
