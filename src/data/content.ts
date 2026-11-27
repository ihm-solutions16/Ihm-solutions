export type Lang = 'ar' | 'fr';
export type Theme = 'dark' | 'light';

export type ServiceCategory = 'all' | 'building' | 'operations' | 'specialized';

export interface ServiceItem {
  id:
    | 'interior'
    | 'plumbing'
    | 'electricity'
    | 'transport'
    | 'cleaning'
    | 'security'
    | 'construction'
    | 'events';
  num: string;
  category: Exclude<ServiceCategory, 'all'>;
  featured?: boolean;
  title: Record<Lang, string>;
  summary: Record<Lang, string>;
  deliverables: Record<Lang, string[]>;
}

export const COMPANY = {
  name: 'IHM SOLUTIONS',
  phones: [
    { display: '0774 61 73 89', href: 'tel:+213774617389' },
    { display: '0774 23 16 89', href: 'tel:+213774231689' },
  ],
  smsHref: 'sms:+213774617389',
  email: 'contact@ihm-solutions.dz',
  instagramUrl: 'https://www.instagram.com/ihm_solutions?jplx=ZnFka2xwY2JwZDA2',
  instagramHandle: '@ihm_solutions',
  mapsUrl: 'https://maps.app.goo.gl/NC14G9kPFmshVVEd7?g_st=ac',
  legal: {
    rc: '28/00 2881075 A19',
    nif: '1922 8160 2048 120',
    nis: '1992 2816 0204 826',
    ai: '28160766481',
  },
} as const;

export const SERVICES: ServiceItem[] = [
  {
    id: 'interior',
    num: '01',
    category: 'building',
    featured: true,
    title: {
      fr: 'Aménagement intérieur',
      ar: 'التهيئة الداخلية',
    },
    summary: {
      fr: 'Conception, rénovation et agencement sur mesure pour logements, bureaux et locaux commerciaux.',
      ar: 'تصميم وترميم وتجهيز حسب الطلب للمنازل والمكاتب والمحلات التجارية.',
    },
    deliverables: {
      fr: ['Cloisons, faux plafonds et peinture', 'Agencement cuisine, bureau et vitrine'],
      ar: ['فواصل وأسقف مستعارة وطلاء', 'تجهيز المطابخ والمكاتب والواجهات'],
    },
  },
  {
    id: 'plumbing',
    num: '02',
    category: 'building',
    title: {
      fr: 'Plomberie et sanitaire',
      ar: 'السباكة والتجهيزات الصحية',
    },
    summary: {
      fr: 'Installation, dépannage d’urgence, recherche de fuite et mise en place de tuyauterie.',
      ar: 'تركيب وإصلاح استعجالي وكشف التسربات وتمديد الأنابيب.',
    },
    deliverables: {
      fr: ['Réparation de fuites et débouchage', 'Chaudières, chauffe-eau et sanitaires'],
      ar: ['إصلاح التسربات وتسليك القنوات', 'تركيب السخانات والتجهيزات الصحية'],
    },
  },
  {
    id: 'electricity',
    num: '03',
    category: 'building',
    title: {
      fr: 'Électricité générale',
      ar: 'الكهرباء العامة',
    },
    summary: {
      fr: 'Installation complète, contrôle de tableaux électriques, dépannage et mise aux normes.',
      ar: 'تركيب شامل ومراقبة اللوحات الكهربائية وإصلاح الأعطال والمطابقة للمعايير.',
    },
    deliverables: {
      fr: ['Tableaux électriques et mise à la terre', 'Éclairage intérieur, extérieur et prises'],
      ar: ['لوحات التوزيع والتأريض الكهربائي', 'الإنارة الداخلية والخارجية والمآخذ'],
    },
  },
  {
    id: 'construction',
    num: '04',
    category: 'building',
    title: {
      fr: 'Travaux de construction',
      ar: 'أشغال البناء',
    },
    summary: {
      fr: 'Maçonnerie, gros œuvre léger, réhabilitation de façades, étanchéité et travaux divers.',
      ar: 'بناء وترميم الواجهات وعزل الأسطح وأشغال الصيانة العامة المتنوعة.',
    },
    deliverables: {
      fr: ['Maçonnerie, carrelage et enduits', 'Étanchéité toiture et reprise structurelle'],
      ar: ['أشغال البناء والتبليط والتلبيس', 'عزل الأسطح والترميم الإنشائي'],
    },
  },
  {
    id: 'security',
    num: '05',
    category: 'specialized',
    featured: true,
    title: {
      fr: 'Sécurité et alarmes',
      ar: 'الأمن والإنذار',
    },
    summary: {
      fr: 'Systèmes de vidéosurveillance HD, alarmes anti-intrusion et contrôle d’accès pour sites sensibles.',
      ar: 'أنظمة المراقبة بالكاميرات عالية الدقة والإنذار ضد التسلل والتحكم في الدخول.',
    },
    deliverables: {
      fr: ['Caméras IP, enregistreurs NVR et accès mobile', 'Interphones, digicodes et alarmes'],
      ar: ['كاميرات مراقبة متصلة بالهاتف', 'أجهزة إنذار وأقفال ذكية وتحكم بالدخول'],
    },
  },
  {
    id: 'transport',
    num: '06',
    category: 'operations',
    title: {
      fr: 'Transports et logistique',
      ar: 'النقل والخدمات اللوجستية',
    },
    summary: {
      fr: 'Transport sécurisé de matériel, déménagement résidentiel ou d’entreprise et fret urbain.',
      ar: 'نقل آمن للمعدات ونقل الأثاث للمنازل والمؤسسات وشحن البضائع.',
    },
    deliverables: {
      fr: ['Déménagement clé en main et manutention', 'Livraison de matériel et fret inter-wilayas'],
      ar: ['نقل الأثاث والمكاتب مع التغليف', 'نقل المعدات وشحن البضائع'],
    },
  },
  {
    id: 'cleaning',
    num: '07',
    category: 'operations',
    title: {
      fr: 'Nettoyage et entretien',
      ar: 'التنظيف والصيانة',
    },
    summary: {
      fr: 'Nettoyage professionnel, remise en état après chantier et désinfection complète des locaux.',
      ar: 'تنظيف احترافي وتنظيف ما بعد الأشغال وتعقيم شامل للمنازل والمؤسسات.',
    },
    deliverables: {
      fr: ['Entretien régulier de bureaux et immeubles', 'Nettoyage fin de chantier et désinfection'],
      ar: ['تنظيف دوري للمكاتب والعمارات', 'تنظيف ما بعد الأشغال والتعقيم'],
    },
  },
  {
    id: 'events',
    num: '08',
    category: 'specialized',
    title: {
      fr: 'Événementiel et traiteur',
      ar: 'المناسبات والإطعام',
    },
    summary: {
      fr: 'Organisation complète d’événements privés ou professionnels, logistique de salle et traiteur.',
      ar: 'تنظيم شامل للمناسبات العائلية والمهنية وتجهيز القاعات وخدمات الإطعام.',
    },
    deliverables: {
      fr: ['Séminaires, réceptions et buffets d’entreprise', 'Sonorisation, accueil et service traiteur'],
      ar: ['ندوات وحفلات استقبال ومآدب للشركات', 'تجهيز صوتي وضيافة وخدمات إطعام'],
    },
  },
];

export const ALGIERS_COMMUNES = [
  { fr: 'Kouba, Alger', ar: 'القبة، الجزائر' },
  { fr: 'Hussein Dey, Alger', ar: 'حسين داي، الجزائر' },
  { fr: 'Bir Mourad Raïs, Alger', ar: 'بئر مراد رايس، الجزائر' },
  { fr: 'Hydra, Alger', ar: 'حيدرة، الجزائر' },
  { fr: 'El Biar, Alger', ar: 'الأبيار، الجزائر' },
  { fr: 'Bab Ezzouar, Alger', ar: 'باب الزوار، الجزائر' },
  { fr: 'Dar El Beïda, Alger', ar: 'الدار البيضاء، الجزائر' },
  { fr: 'Autre commune d’Alger', ar: 'بلدية أخرى بالجزائر العاصمة' },
];

export const UI_COPY = {
  fr: {
    nav: {
      services: 'Services',
      process: 'Méthode',
      request: 'Demande',
      contact: 'Contact',
      callCta: '0774 61 73 89',
    },
    hero: {
      meta: 'Services à domicile et pour entreprises · Kouba, Alger',
      titleStart: 'Un seul coup de fil',
      titleEm: 'suffit.',
      lead: "IHM SOLUTIONS réunit des partenaires soigneusement sélectionnés pour régler les imprévus du quotidien. Plus besoin de chercher quelqu'un qui connaît quelqu'un. Nous vous envoyons un prestataire expérimenté et qualifié.",
      primaryCta: 'Appeler · 0774 61 73 89',
      secondaryCta: 'Demander une intervention',
      logoAlt: 'Logo IHM SOLUTIONS : bouclier rouge, lettres IHM et caméra de surveillance',
      langLabel: 'Langue',
      themeDark: 'Sombre',
      themeLight: 'Clair',
      highlights: [
        { value: '8 métiers', label: 'Bâtiment, sécurité, événements et logistique' },
        { value: 'Particuliers & Pro', label: 'Logements, bureaux et sites industriels' },
        { value: 'Kouba & Alger', label: 'Intervention rapide sur le Grand Alger' },
        { value: 'Suivi direct', label: 'Évaluation client après chaque mission' },
      ],
    },
    services: {
      eyebrow: "Nos domaines d'expertise",
      title: 'Huit métiers, un seul interlocuteur',
      sub: "Du dépannage urgent à l'organisation d'un événement, appelez IHM SOLUTIONS et nous trouvons le bon professionnel.",
      filters: {
        all: 'Tous (8)',
        building: 'Bâtiment & Technique',
        operations: 'Logistique & Entretien',
        specialized: 'Sécurité & Événements',
      },
      orderAction: 'Demander ce service',
    },
    process: {
      eyebrow: 'Comment ça marche',
      title: 'Trois étapes, sans mauvaise surprise',
      sub: 'Une coordination claire du premier appel jusqu’au contrôle qualité final.',
      steps: [
        {
          num: '01',
          title: 'Vous appelez ou déposez votre demande',
          desc: 'Un seul numéro ou notre formulaire direct pour décrire votre besoin, quel que soit le domaine.',
        },
        {
          num: '02',
          title: 'Nous envoyons un prestataire',
          desc: "Un professionnel expérimenté et qualifié intervient chez vous. Fini l'indisponibilité de dernière minute.",
        },
        {
          num: '03',
          title: "Vous l'évaluez",
          desc: 'Une fois la prestation réalisée, vous donnez votre avis directement. Notre suivi a un seul objectif : vous satisfaire.',
        },
      ],
    },
    portal: {
      eyebrow: 'Coordination & suivi direct',
      title: 'Demander une intervention ou évaluer une mission',
      sub: 'Décrivez votre besoin pour recevoir un numéro de dossier immédiat, suivez une demande existante ou évaluez un prestataire.',
      tabs: {
        request: 'Nouvelle demande',
        track: 'Suivi de dossier',
        review: 'Évaluer un prestataire',
      },
      form: {
        clientTypeLabel: 'Type de client',
        individual: 'Particulier',
        business: 'Entreprise',
        nameLabel: 'Nom complet ou raison sociale',
        namePlaceholder: 'Ex. Karim Benali ou SARL Atlas',
        phoneLabel: 'Téléphone',
        phonePlaceholder: '0774 00 00 00',
        emailLabel: 'E-mail (optionnel)',
        emailPlaceholder: 'nom@exemple.dz',
        serviceLabel: 'Domaine concerné',
        communeLabel: 'Commune / Secteur',
        urgencyLabel: 'Délai souhaité',
        urgencies: {
          urgent: 'Urgence (sous 2h)',
          '24h': 'Sous 24 heures',
          scheduled: 'Intervention planifiée',
        },
        detailsLabel: 'Description du besoin',
        detailsPlaceholder: 'Précisez la nature du travail, l’adresse exacte à Kouba ou Alger et vos disponibilités...',
        submit: 'Envoyer la demande',
        submitting: 'Envoi en cours...',
        successTitle: 'Demande enregistrée',
        successDesc: 'Votre dossier a été transmis à notre équipe de coordination à Kouba.',
        refLabel: 'Numéro de référence',
        newRequest: 'Créer une autre demande',
        errors: {
          INVALID_NAME: 'Veuillez saisir un nom complet valide (2 caractères minimum).',
          INVALID_PHONE: 'Veuillez saisir un numéro de téléphone algérien valide.',
          INVALID_EMAIL: 'Adresse e-mail invalide.',
          INVALID_SERVICE: 'Veuillez sélectionner un domaine de service.',
          INVALID_DETAILS: 'Veuillez décrire brièvement votre besoin (6 caractères minimum).',
          GENERIC: 'Impossible d’enregistrer la demande. Appelez-nous directement au 0774 61 73 89.',
        },
      },
      track: {
        label: 'Numéro de référence du dossier',
        placeholder: 'Ex. IHM-2026-100142',
        submit: 'Rechercher',
        searching: 'Recherche...',
        notFound: 'Aucun dossier trouvé avec cette référence. Vérifiez le code ou appelez le 0774 61 73 89.',
        statusLabels: {
          received: 'Reçue · En cours de coordination',
          assigned: 'Prestataire assigné',
          completed: 'Intervention terminée',
        },
        fields: {
          ref: 'Référence',
          service: 'Service',
          commune: 'Secteur',
          urgency: 'Délai',
          created: 'Date d’envoi',
        },
      },
      review: {
        nameLabel: 'Votre nom',
        namePlaceholder: 'Ex. Nadia Mansouri',
        serviceLabel: 'Prestation réalisée',
        refLabel: 'Référence dossier (optionnel)',
        refPlaceholder: 'IHM-2026-...',
        ratingLabel: 'Note de satisfaction',
        commentLabel: 'Votre retour sur le prestataire',
        commentPlaceholder: 'Ponctualité, qualité d’exécution, propreté du chantier...',
        submit: 'Publier l’évaluation',
        submitting: 'Envoi...',
        success: 'Merci ! Votre évaluation a bien été enregistrée pour notre suivi qualité.',
        recentTitle: 'Dernières évaluations clients',
        emptyReviews: 'Aucune évaluation publiée pour le moment. Soyez le premier à noter une intervention.',
        errors: {
          INVALID_NAME: 'Veuillez indiquer votre nom.',
          INVALID_COMMENT: 'Veuillez rédiger un commentaire bref (4 caractères minimum).',
          GENERIC: 'Impossible d’enregistrer votre avis pour le moment.',
        },
      },
    },
    contact: {
      eyebrow: 'Contact et localisation',
      title: 'Parlons de votre besoin',
      sub: 'Joignez directement notre permanence téléphonique ou rendez-nous visite à Kouba.',
      telTitle: 'Téléphone',
      telHint: 'Réponse directe et orientation immédiate',
      mailTitle: 'E-mail',
      copy: 'Copier',
      copied: 'Copié',
      addrTitle: 'Adresse',
      addrValue: 'Kouba, Alger, Algérie',
      mapsLink: 'Ouvrir dans Google Maps',
    },
    footer: {
      legalTitle: 'Garanties et mentions légales',
      rc: 'RC',
      nif: 'NIF',
      nis: 'NIS',
      ai: "Article d'imposition",
      copyright: '© IHM SOLUTIONS · Kouba, Alger',
    },
  },
  ar: {
    nav: {
      services: 'الخدمات',
      process: 'كيف نعمل',
      request: 'طلب خدمة',
      contact: 'اتصل بنا',
      callCta: '0774 61 73 89',
    },
    hero: {
      meta: 'خدمات للمنازل والمؤسسات · القبة، الجزائر',
      titleStart: 'مكالمة هاتفية واحدة',
      titleEm: 'تكفي.',
      lead: 'تضع IHM SOLUTIONS بين يديك شركاء تم اختيارهم بعناية لحل مشاكل الحياة اليومية. لا حاجة للبحث عن شخص يعرف شخصًا. نرسل إليك مقدّم خدمة ذا خبرة ومؤهَّلًا.',
      primaryCta: 'اتصل الآن · 0774 61 73 89',
      secondaryCta: 'اطلب تدخّلًا الآن',
      logoAlt: 'شعار IHM SOLUTIONS: درع أحمر وحروف IHM وكاميرا مراقبة',
      langLabel: 'اللغة',
      themeDark: 'داكن',
      themeLight: 'فاتح',
      highlights: [
        { value: '8 مجالات', label: 'البناء، الأمن، المناسبات والخدمات اللوجستية' },
        { value: 'أفراد ومؤسسات', label: 'منازل، مكاتب ومواقع مهنية' },
        { value: 'القبة والجزائر', label: 'تدخّل سريع عبر الجزائر العاصمة' },
        { value: 'متابعة مباشرة', label: 'تقييم العميل بعد كل خدمة' },
      ],
    },
    services: {
      eyebrow: 'مجالات خبرتنا',
      title: 'ثمانية مجالات ومحاور واحد',
      sub: 'من التدخل الاستعجالي إلى تنظيم حفل، اتصل بـ IHM SOLUTIONS ونجد لك المحترف المناسب.',
      filters: {
        all: 'الكل (8)',
        building: 'البناء والتقنية',
        operations: 'النقل والتنظيف',
        specialized: 'الأمن والمناسبات',
      },
      orderAction: 'اطلب هذه الخدمة',
    },
    process: {
      eyebrow: 'كيف نعمل',
      title: 'ثلاث خطوات بلا مفاجآت سيئة',
      sub: 'تنسيق واضح من لحظة اتصالك الأولى حتى تقييمك النهائي للخدمة.',
      steps: [
        {
          num: '01',
          title: 'تتصل بنا أو تسجل طلبك',
          desc: 'رقم واحد أو نموذج مباشر تشرح فيه حاجتك، مهما كان المجال.',
        },
        {
          num: '02',
          title: 'نرسل لك مقدّم خدمة',
          desc: 'يتدخل عندك محترف ذو خبرة ومؤهَّل. وداعًا لاعتذارات اللحظة الأخيرة.',
        },
        {
          num: '03',
          title: 'تقيّمه أنت',
          desc: 'بعد إنجاز الخدمة تعطي رأيك مباشرة. ومتابعتنا لها هدف واحد: رضاك.',
        },
      ],
    },
    portal: {
      eyebrow: 'التنسيق والمتابعة المباشرة',
      title: 'اطلب خدمة أو قيّم تدخّلًا منجزًا',
      sub: 'سجّل طلبك للحصول على رقم متابعة فوري، أو تتبّع طلبًا قائمًا، أو شارك تقييمك بعد انتهاء الخدمة.',
      tabs: {
        request: 'طلب خدمة جديد',
        track: 'تتبّع الطلب',
        review: 'تقييم مقدّم الخدمة',
      },
      form: {
        clientTypeLabel: 'نوع العميل',
        individual: 'فرد / منزل',
        business: 'مؤسسة / شركة',
        nameLabel: 'الاسم الكامل أو اسم المؤسسة',
        namePlaceholder: 'مثال: كريم بن علي أو شركة أطلس',
        phoneLabel: 'رقم الهاتف',
        phonePlaceholder: '0774 00 00 00',
        emailLabel: 'البريد الإلكتروني (اختياري)',
        emailPlaceholder: 'name@example.dz',
        serviceLabel: 'المجال المطلوب',
        communeLabel: 'البلدية / المنطقة',
        urgencyLabel: 'الأولوية والوقت',
        urgencies: {
          urgent: 'استعجالي (خلال ساعتين)',
          '24h': 'خلال 24 ساعة',
          scheduled: 'موعد مجدول',
        },
        detailsLabel: 'تفاصيل الطلب',
        detailsPlaceholder: 'وضّح طبيعة العمل المطلوب والعنوان الدقيق في القبة أو الجزائر العاصمة والوقت المناسب...',
        submit: 'إرسال الطلب',
        submitting: 'جاري الإرسال...',
        successTitle: 'تم تسجيل طلبك بنجاح',
        successDesc: 'تم استلام ملفك وإحالته إلى فريق التنسيق في القبة للتواصل معك فورًا.',
        refLabel: 'رقم مرجع الطلب',
        newRequest: 'تسجيل طلب آخر',
        errors: {
          INVALID_NAME: 'يرجى إدخال اسم صحيح (حرفان على الأقل).',
          INVALID_PHONE: 'يرجى إدخال رقم هاتف جزائري صحيح.',
          INVALID_EMAIL: 'صيغة البريد الإلكتروني غير صحيحة.',
          INVALID_SERVICE: 'يرجى اختيار المجال المطلوب.',
          INVALID_DETAILS: 'يرجى كتابة وصف مختصر للطلب (6 أحرف على الأقل).',
          GENERIC: 'تعذر إرسال الطلب حاليًا. يمكنك الاتصال بنا مباشرة على 0774 61 73 89.',
        },
      },
      track: {
        label: 'رقم مرجع الطلب',
        placeholder: 'مثال: IHM-2026-100142',
        submit: 'بحث',
        searching: 'جاري البحث...',
        notFound: 'لم يتم العثور على طلب بهذا المرجع. تأكد من الرقم أو اتصل على 0774 61 73 89.',
        statusLabels: {
          received: 'تم الاستلام · قيد التنسيق',
          assigned: 'تم تعيين مقدّم الخدمة',
          completed: 'اكتمل التدخّل',
        },
        fields: {
          ref: 'المرجع',
          service: 'الخدمة',
          commune: 'المنطقة',
          urgency: 'الأولوية',
          created: 'تاريخ التسجيل',
        },
      },
      review: {
        nameLabel: 'اسمك',
        namePlaceholder: 'مثال: نادية منصوري',
        serviceLabel: 'الخدمة المنجزة',
        refLabel: 'مرجع الطلب (اختياري)',
        refPlaceholder: 'IHM-2026-...',
        ratingLabel: 'درجة الرضا',
        commentLabel: 'رأيك في أداء مقدّم الخدمة',
        commentPlaceholder: 'الالتزام بالموعد، جودة العمل، نظافة المكان...',
        submit: 'نشر التقييم',
        submitting: 'جاري الحفظ...',
        success: 'شكرًا لك! تم تسجيل تقييمك ضمن متابعة الجودة المباشرة.',
        recentTitle: 'أحدث تقييمات العملاء',
        emptyReviews: 'لا توجد تقييمات منشورة بعد. كن أول من يشارك رأيه بعد إنجاز الخدمة.',
        errors: {
          INVALID_NAME: 'يرجى إدخال اسمك.',
          INVALID_COMMENT: 'يرجى كتابة تعليق مختصر (4 أحرف على الأقل).',
          GENERIC: 'تعذر حفظ التقييم حاليًا.',
        },
      },
    },
    contact: {
      eyebrow: 'الاتصال والموقع',
      title: 'لنتحدث عن حاجتك',
      sub: 'تواصل مباشرة مع فريقنا الهاتفي أو زر مقرّنا في القبة.',
      telTitle: 'الهاتف',
      telHint: 'رد مباشر وتوجيه فوري لأقرب مختص',
      mailTitle: 'البريد الإلكتروني',
      copy: 'نسخ',
      copied: 'تم النسخ',
      addrTitle: 'العنوان',
      addrValue: 'القبة، الجزائر العاصمة، الجزائر',
      mapsLink: 'افتح في خرائط Google',
    },
    footer: {
      legalTitle: 'الضمانات والبيانات القانونية',
      rc: 'السجل التجاري (RC)',
      nif: 'رقم التعريف الجبائي (NIF)',
      nis: 'رقم التعريف الإحصائي (NIS)',
      ai: 'رقم مادة الضريبة',
      copyright: '© IHM SOLUTIONS · القبة، الجزائر',
    },
  },
} as const;
