import type { EN_COPY } from "./en";

type DeepString<T> = {
  [K in keyof T]: T[K] extends readonly string[]
    ? readonly string[]
    : T[K] extends object
      ? DeepString<T[K]>
      : string;
};

export const HI_COPY: DeepString<typeof EN_COPY> = {
  common: {
    home: "होम",
    call1930: "1930 पर कॉल करें",
    privacyLine: "निजी। आपके डिवाइस से कुछ भी बाहर नहीं जाता।",
    clearDataBtn: "मेरा डेटा हटाएं",
    clearDialogTitle: "क्या आपने जो लिखा है वह सब हटाएं?",
    clearDialogConfirm: "हटाएं",
    clearDialogCancel: "रद्द करें",
    disclaimer:
      "CyberSeva केवल मार्गदर्शन देता है। यह पुलिस या वकील नहीं है, और पैसे वापस मिलने की गारंटी नहीं दे सकता।",
    privacyDetailsSummary: "गोपनीयता विवरण",
    privacyDetailsBody:
      "लॉग-इन की जरूरत नहीं है। आप जो लिखते हैं वह आपके ब्राउज़र (sessionStorage) में तब तक रहता है जब तक आप इसे हटाते नहीं या टैब बंद नहीं करते।",
    advancedSummary: "उन्नत (डेवलपर्स के लिए)",
    exampleStrip: "उदाहरण — यह आपका मामला नहीं है।",
    clearExample: "उदाहरण हटाएं",
    tryExample: "एक उदाहरण आज़माएं",
    moreDetails: "अधिक विवरण",
    how: "कैसे?",
    langHonestyNote:
      "हम अंग्रेज़ी, हिन्दी और कन्नड़ सबसे बेहतर समझते हैं। फिर भी आप अपने शब्दों में बता सकते हैं कि क्या हुआ।"
  },
  companion: {
    title: "बताएं क्या हुआ",
    intro: "लिखें या बोलें। हम बताएंगे कि सबसे पहले क्या करना है।",
    greeting:
      "हमें खेद है कि आपके साथ ऐसा हुआ। इसमें आपकी गलती नहीं है। अपने शब्दों में बताएं कि क्या हुआ।",
    speakBtn: "बोलकर बताएं",
    stopSpeakBtn: "सुनना बंद करें",
    inputLabel: "क्या हुआ?",
    sendBtn: "भेजें",
    readMore: "और पढ़ें",
    whatWeFound: "हमें क्या मिला",
    doTheseNow: "अभी ये करें",
    openTodoBtn: "मेरी टू-डू सूची खोलें",
    nextLabel: "अगला: आपकी टू-डू सूची"
  },
  analyze: {
    title: "संदेश जांचें",
    intro: "यहाँ पेस्ट करें। हम बताएंगे कि यह स्कैम जैसा लगता है या नहीं।",
    inputLabel: "संदेश यहाँ पेस्ट करें",
    checkBtn: "जांचें",
    whatToDo: "क्या करें",
    whyWeThinkSo: "हमें ऐसा क्यों लगता है",
    howWeDecided: "हमने कैसे तय किया",
    checkSenderLink: "भेजने वाले की जांच करें",
    nextHelpBtn: "पैसे कट गए? अभी मदद लें"
  },
  verify: {
    title: "नंबर या वेबसाइट जांचें",
    intro: "वेबसाइट लिंक या किसने कॉल किया, यह डालें। हम जांचेंगे कि यह असली है या नहीं।",
    inputLabel: "फोन नंबर या वेबसाइट",
    orgLabel: "वे खुद को कौन बता रहे हैं",
    checkBtn: "जांचें",
    officialTitle: "उनसे संपर्क करने के आधिकारिक तरीके",
    nextLabel: "अगला: संदेश जांचें"
  },
  journey: {
    title: "स्कैम में आगे क्या होता है",
    intro: "स्कैमर एक तय स्क्रिप्ट का पालन करते हैं। देखें कि कॉल किस ओर जा रहा है।",
    nextMsgBtn: "अगला संदेश",
    resetBtn: "फिर से शुरू करें",
    whatToDoNow: "अभी क्या करें",
    nextLabel: "अगला: संदेश जांचें"
  },
  timeline: {
    title: "मेरे सबूत",
    intro: "हर संदेश, कॉल और भुगतान को क्रम से रखें।",
    emptyTitle: "अभी यहाँ कुछ नहीं है",
    addBtn: "जो हुआ वह जोड़ें",
    collectTitle: "क्या संभालकर रखें",
    collectItems: [
      "चैट के स्क्रीनशॉट।",
      "कॉल करने वाले के फोन नंबर।",
      "भुगतान की रसीदें।"
    ],
    weNoticed: "हमने ध्यान दिया",
    copyPoliceBtn: "पुलिस के लिए कॉपी करें",
    nextLabel: "अगला: cybercrime.gov.in पर रिपोर्ट करें"
  },
  recovery: {
    title: "आपकी टू-डू सूची",
    intro: "इन्हें क्रम से करें। ऊपर से शुरू करें।",
    topCallTitle: "पैसे चले गए? अभी 1930 पर कॉल करें",
    topCallSub: "फिर अपने बैंक को बताएं।",
    secondScamLink: "कोई पैसे वापस दिलाने का वादा कर रहा है? इसे जांचें।",
    whatHappened: "क्या हुआ?",
    amountLabel: "नुकसान की राशि (वैकल्पिक, ₹)",
    refLabel: "शिकायत संख्या (वैकल्पिक)",
    doNowGroup: "अभी करें (पहला घंटा)",
    todayGroup: "आज",
    laterGroup: "बाद में",
    complaintReady: "आपकी शिकायत तैयार है",
    copyTextBtn: "टेक्स्ट कॉपी करें",
    openPortalBtn: "cybercrime.gov.in खोलें",
    downloadBtn: "डाउनलोड करें",
    previewSummary: "पूर्वावलोकन",
    remindersTitle: "रिमाइंडर सहेजें",
    nextLabel: "अगला: अपने सबूत संभालें"
  },
  second: {
    title: "नकली रिकवरी एजेंट",
    intro: "स्कैमर फिर से कॉल कर सकते हैं और आपके पैसे वापस दिलाने की पेशकश कर सकते हैं।",
    rule: "फीस लेकर कोई आपके पैसे वापस नहीं दिला सकता। कभी पैसे न दें।",
    inputLabel: "उनका संदेश पेस्ट करें",
    checkBtn: "जांचें",
    useContextLabel: "मेरे केस का विवरण इस्तेमाल करें (आपके डिवाइस पर ही रहता है)",
    stopPayText: "पैसे न दें। उन्हें ब्लॉक करें। संदेश संभालकर रखें।",
    whyTitle: "क्यों",
    nextLabel: "अगला: आपकी टू-डू सूची"
  },
  family: {
    title: "किसी भरोसेमंद व्यक्ति से मदद मांगें",
    intro: "चुनें कि किससे मदद मांगनी है और वे क्या देख सकते हैं।",
    step1: "1. आप किससे पूछेंगे?",
    nameLabel: "नाम (उदाहरण: मीरा)",
    addBtn: "जोड़ें",
    step2: "2. वे क्या देख सकते हैं?",
    step3: "3. भेजें",
    whatsappBtn: "WhatsApp पर भेजें",
    smsBtn: "SMS से भेजें",
    stopBtn: "साझा करना बंद करें",
    privacyNote: "जब तक आप अपने ऐप में भेजें पर टैप नहीं करते, कुछ भी आपके डिवाइस से बाहर नहीं जाता।",
    nextLabel: "अपनी टू-डू सूची पर वापस जाएं"
  },
  simulate: {
    title: "स्कैम पहचानने का अभ्यास करें",
    intro: "तीन छोटी कहानियाँ। चुनें कि आप क्या करेंगे।",
    beforeTitle: "शुरू करने से पहले",
    beforePrompt: "आपको कितना भरोसा है कि आप स्कैम कॉल पहचान सकते हैं?",
    scaleNote: "1 भरोसा नहीं · 5 पूरा भरोसा",
    afterTitle: "अब आपको कितना भरोसा है?",
    takeawaysTitle: "याद रखने योग्य तीन बातें",
    nextLabel: "असली संदेश जांचें"
  }
};
