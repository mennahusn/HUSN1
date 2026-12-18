/* Curriculum and lesson content.
   Enable only the first beginner unit during the pilot.
   Keep this file separate from interface logic so new lessons can be authored later. */
window.HUSN = Object.freeze({
  videoPath: "Assets/lesson-01.mp4",
  speakingPass: 90,
  quizPass: 75,
  levels: [
    {
      id: "beginner", name: "Beginner", ar: "مبتدئ", cefr: "A1–A2",
      available: true,
      description: "Understand simple dialogues and speak in familiar situations.",
      units: [
        ["Getting to know each other", "التعارف"],
        ["At the airport", "في المطار"],
        ["At the café", "في المقهى"],
        ["Shopping", "التسوق"],
        ["Asking for directions", "السؤال عن الطريق"],
        ["Daily routine", "الروتين اليومي"],
        ["Family and friends", "الأسرة والأصدقاء"],
        ["At the hotel", "في الفندق"],
        ["Making an appointment", "حجز موعد"],
        ["Review & conversation", "مراجعة ومحادثة"]
      ]
    },
    {
      id: "intermediate", name: "Intermediate", ar: "متوسط", cefr: "B1–B2",
      available: false,
      description: "Connect your ideas, explain reasons and share opinions.",
      units: [
        ["In a work meeting", "في اجتماع عمل"], ["Travel experiences", "تجارب السفر"],
        ["Education and ambition", "التعليم والطموح"], ["Technology in daily life", "التقنية في حياتنا"],
        ["Health and habits", "الصحة والعادات"], ["Books and culture", "الكتب والثقافة"],
        ["Environment", "البيئة"], ["Solving problems", "حل المشكلات"],
        ["Agreeing and disagreeing", "الاتفاق والاختلاف"], ["Review & discussion", "مراجعة ونقاش"]
      ]
    },
    {
      id: "advanced", name: "Advanced", ar: "متقدم", cefr: "C1–C2",
      available: false,
      description: "Express complex ideas with precision, flexibility and confidence.",
      units: [
        ["Presenting an argument", "عرض الحجة"], ["Public speaking", "التحدث أمام الجمهور"],
        ["Media and society", "الإعلام والمجتمع"], ["Cultural identity", "الهوية الثقافية"],
        ["Negotiation", "التفاوض"], ["Literary discussion", "النقاش الأدبي"],
        ["Ethics and technology", "الأخلاق والتقنية"], ["Critical analysis", "التحليل النقدي"],
        ["Persuasion and debate", "الإقناع والمناظرة"], ["Final discussion", "النقاش الختامي"]
      ]
    }
  ],
  lesson: {
    id: "beginner-01",
    title: "Getting to know each other",
    ar: "التَّعَارُفُ",
    objective: "Greet someone, introduce yourself, ask why they came to Egypt, and say goodbye.",
    roles: [
      {name: "Ahmad", ar: "أَحْمَدُ", initial: "A"},
      {name: "Bilal", ar: "بِلَالٌ", initial: "B"}
    ],
    // Transcribed from the supplied lesson image; translations support learners.
    dialogue: [
      {role: 0, ar: "السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ.", en: "Peace be upon you, and God's mercy and blessings."},
      {role: 1, ar: "وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ.", en: "And peace be upon you, and God's mercy and blessings."},
      {role: 0, ar: "أَنَا أَحْمَدُ مِنْ أَلْمَانِيَا.", en: "I am Ahmad from Germany."},
      {role: 1, ar: "وَأَنَا بِلَالٌ مِنْ بَاكِسْتَانَ.", en: "And I am Bilal from Pakistan."},
      {role: 0, ar: "لِمَاذَا جِئْتَ إِلَى مِصْرَ؟", en: "Why did you come to Egypt?"},
      {role: 1, ar: "لِأَتَعَلَّمَ فِي الْأَزْهَرِ الشَّرِيفِ.", en: "To study at Al-Azhar Al-Sharif."},
      {role: 0, ar: "وَأَنَا أَيْضًا.", en: "Me too."},
      {role: 1, ar: "شَرُفْتُ بِمَعْرِفَتِكَ.", en: "Pleased to meet you."},
      {role: 0, ar: "وَأَنَا كَذَلِكَ.", en: "Likewise."},
      {role: 1, ar: "إِلَى اللِّقَاءِ.", en: "Goodbye."},
      {role: 0, ar: "إِلَى اللِّقَاءِ.", en: "Goodbye."}
    ],
    fill: [
      {ar: "أَنَا أَحْمَدُ مِنْ ___.", hint: "I am Ahmad from Germany.", answers: ["ألمانيا"]},
      {ar: "وَأَنَا بِلَالٌ مِنْ ___.", hint: "And I am Bilal from Pakistan.", answers: ["باكستان"]},
      {ar: "لِمَاذَا جِئْتَ إِلَى ___؟", hint: "Why did you come to Egypt?", answers: ["مصر"]},
      {ar: "لِأَتَعَلَّمَ فِي ___ الشَّرِيفِ.", hint: "To study at Al-Azhar Al-Sharif.", answers: ["الأزهر"]},
      {ar: "شَرُفْتُ بِـ___.", hint: "Pleased to meet you.", answers: ["معرفتك", "بمعرفتك"]}
    ],
    quiz: [
      {ar: "مِنْ أَيْنَ أَحْمَدُ؟", options: ["مِنْ أَلْمَانِيَا", "مِنْ مِصْرَ", "مِنْ بَاكِسْتَانَ"], answer: 0},
      {ar: "مِنْ أَيْنَ بِلَالٌ؟", options: ["مِنْ أَلْمَانِيَا", "مِنْ بَاكِسْتَانَ", "مِنْ مِصْرَ"], answer: 1},
      {ar: "لِمَاذَا جَاءَ بِلَالٌ إِلَى مِصْرَ؟", options: ["لِلسِّيَاحَةِ", "لِلْعَمَلِ", "لِلتَّعَلُّمِ فِي الْأَزْهَرِ الشَّرِيفِ"], answer: 2},
      {ar: "مَاذَا يَقُولُ بِلَالٌ عِنْدَ الْوَدَاعِ؟", options: ["صَبَاحُ الْخَيْرِ", "إِلَى اللِّقَاءِ", "شُكْرًا"], answer: 1}
    ]
  }
});
