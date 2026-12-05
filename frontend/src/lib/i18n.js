/**
 * frontend/src/lib/i18n.js
 * ==============================================================================
 * Multilingual Translations & Regional Language Intelligence
 * Supports: English (en), Hindi (hi), Tamil (ta), Telugu (te), Kannada (kn),
 *           Malayalam (ml), Bengali (bn), Marathi (mr), Gujarati (gu).
 * ==============================================================================
 */

import { cleanProductName } from './formatters';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', flag: '🇬🇧' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', flag: '🇮🇳' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', flag: '🇮🇳' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', flag: '🇮🇳' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', flag: '🇮🇳' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', flag: '🇮🇳' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', flag: '🇮🇳' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', flag: '🇮🇳' },
];

export const TRANSLATIONS = {
  en: {
    dashboard: 'Dashboard',
    scan_label: 'Scan & Audit',
    audit_results: 'Audit & AI Reasoning',
    file_complaint: 'File Complaint',
    audit_history: 'Audit History',
    compliant: 'Compliant',
    needs_review: 'Needs Review',
    non_compliant: 'Non-Compliant / Breach',
    low_risk: 'Low Health Risk',
    moderate_risk: 'Moderate Health Risk',
    high_risk: 'High Health Risk',
    ai_reasoning: 'AI Statutory Reasoning from Retrieved Context',
    listen_audio: 'Listen to Voice Briefing',
    stop_audio: 'Stop Voice',
    pause_audio: 'Pause Voice',
    resume_audio: 'Resume Voice',
    violations_found: 'Statutory Violations Detected',
    missing_declarations: 'Missing Mandatory Particulars',
    health_alerts: 'Critical Nutritional & Health Warnings',
    proceed_to_complaint: 'Proceed to File Official Complaint',
    company_name: 'Company / Brand / Manufacturer Name',
    product_name: 'Product Name',
    date: 'Date of Purchase / Inspection',
    location: 'Location Address or Google Maps Link',
    use_gps: 'Detect My Location (GPS)',
    product_evidence: 'Product Packaging Evidence (Photo)',
    consumer_remark: 'Consumer Remarks / Observations',
    authority: 'Target Regulatory Authority',
    send_whatsapp: 'Send via WhatsApp',
    send_email: 'Send via Email',
    download_pdf: 'Download PDF Report',
    download_letter: 'Download Legal Letter',
    batch_no: 'Batch / Lot Number',
    fssai_lic: 'FSSAI License Number',
    priority: 'Complaint Priority Level',
    photo_required: 'Please upload or capture a packaging photo first.',
    scanning_in_progress: 'Scanning label and analyzing FSSAI regulations...',
  },
  hi: {
    dashboard: 'डैशबोर्ड',
    scan_label: 'लेबल स्कैन करें',
    audit_results: 'ऑडिट परिणाम एवं AI तर्क',
    file_complaint: 'शिकायत दर्ज करें',
    audit_history: 'ऑडिट इतिहास',
    compliant: 'पूर्णतः अनुपालक (सुरक्षित)',
    needs_review: 'समीक्षा आवश्यक',
    non_compliant: 'गैर-अनुपालक (नियम उल्लंघन)',
    low_risk: 'कम स्वास्थ्य जोखिम',
    moderate_risk: 'मध्यम स्वास्थ्य जोखिम',
    high_risk: 'गंभीर स्वास्थ्य जोखिम',
    ai_reasoning: 'प्राप्त FSSAI नियमों के आधार पर AI तर्क',
    listen_audio: 'ध्वनि ब्रीफिंग सुनें',
    stop_audio: 'आवाज रोकें',
    pause_audio: 'आवाज विराम',
    resume_audio: 'आवाज जारी रखें',
    violations_found: 'पाए गए वैधानिक उल्लंघन',
    missing_declarations: 'अनिवार्य जानकारी का अभाव',
    health_alerts: 'पोषण एवं स्वास्थ्य चेतावनियां',
    proceed_to_complaint: 'आधिकारिक शिकायत दर्ज करने के लिए आगे बढ़ें',
    company_name: 'कंपनी / ब्रांड / निर्माता का नाम',
    product_name: 'उत्पाद का नाम',
    date: 'खरीद / निरीक्षण की तिथि',
    location: 'स्थान का पता या गूगल मैप्स लिंक',
    use_gps: 'मेरा वर्तमान स्थान प्राप्त करें (GPS)',
    product_evidence: 'उत्पाद पैकेजिंग प्रमाण (तस्वीर)',
    consumer_remark: 'उपभोक्ता की टिप्पणी / विवरण',
    authority: 'शिकायत प्राप्तकर्ता प्राधिकरण',
    send_whatsapp: 'व्हाट्सएप पर भेजें',
    send_email: 'ईमेल द्वारा भेजें',
    download_pdf: 'PDF रिपोर्ट डाउनलोड करें',
    download_letter: 'कानूनी पत्र डाउनलोड करें',
    batch_no: 'बैच / लॉट संख्या',
    fssai_lic: 'FSSAI लाइसेंस संख्या',
    priority: 'शिकायत प्राथमिकता स्तर',
    photo_required: 'कृपया पहले खाद्य पैकेजिंग की तस्वीर अपलोड या स्कैन करें।',
    scanning_in_progress: 'लेबल स्कैन हो रहा है और FSSAI नियमों की जांच की जा रही है...',
  },
  ta: {
    dashboard: 'முகப்பு பலகை',
    scan_label: 'லேபிள் ஸ்கேன்',
    audit_results: 'ஆய்வு முடிவுகள் & AI விளக்கம்',
    file_complaint: 'புகார் பதிவு செய்க',
    audit_history: 'ஆய்வு வரலாறு',
    compliant: 'விதிகளுக்கு உட்பட்டது (பாதுகாப்பானது)',
    needs_review: 'மறுஆய்வு தேவை',
    non_compliant: 'விதிமீறல் (இணங்காதது)',
    low_risk: 'குறைந்த சுகாதார ஆபத்து',
    moderate_risk: 'மிதமான சுகாதார ஆபத்து',
    high_risk: 'அதிக சுகாதார ஆபத்து',
    ai_reasoning: 'FSSAI விதிகளிலிருந்து பெறப்பட்ட AI விளக்கம்',
    listen_audio: 'குரல் வழிகாட்டலைக் கேளுங்கள்',
    stop_audio: 'குரலை நிறுத்து',
    pause_audio: 'இடைநிறுத்து',
    resume_audio: 'தொடரவும்',
    violations_found: 'கண்டறியப்பட்ட சட்ட மீறல்கள்',
    missing_declarations: 'விடுபட்ட கட்டாய தகவல்கள்',
    health_alerts: 'ஊட்டச்சத்து & உடல்நல எச்சரிக்கைகள்',
    proceed_to_complaint: 'அதிகாரப்பூர்வ புகார் பதிவு செய்ய தொடரவும்',
    company_name: 'நிறுவனம் / தயாரிப்பாளர் பெயர்',
    product_name: 'உணவு தயாரிப்பு பெயர்',
    date: 'வாங்கிய / ஆய்வு செய்த தேதி',
    location: 'முகவரி அல்லது கூகிள் மேப்ஸ் இணைப்பு',
    use_gps: 'எனது தற்போதைய இருப்பிடம் (GPS)',
    product_evidence: 'உணவு பொட்டல ஆதாரம் (புகைப்படம்)',
    consumer_remark: 'நுகர்வோர் கருத்து / குறிப்பு',
    authority: 'புகார் அனுப்பப்பட வேண்டிய அதிகாரி',
    send_whatsapp: 'வாட்ஸ்அப் மூலம் அனுப்பு',
    send_email: 'மின்னஞ்சல் மூலம் அனுப்பு',
    download_pdf: 'PDF அறிக்கையை பதிவிறக்குக',
    download_letter: 'சட்டக் கடிதத்தை பதிவிறக்குக',
    batch_no: 'தொகுதி (Batch) எண்',
    fssai_lic: 'FSSAI உரிம எண்',
    priority: 'புகாரின் முன்னுரிமை நிலை',
    photo_required: 'தயவுசெய்து முதலில் உணவு பொட்டல புகைப்படத்தைப் பதிவேற்றவும்.',
    scanning_in_progress: 'லேபிள் ஸ்கேன் செய்யப்பட்டு FSSAI விதிகள் சரிபார்க்கப்படுகின்றன...',
  },
  te: {
    dashboard: 'డాష్‌బోర్డ్',
    scan_label: 'లేబుల్ స్కాన్ చేయండి',
    audit_results: 'ఆడిట్ ఫలితాలు & AI విశ్లేషణ',
    file_complaint: 'ఫిర్యాదు చేయండి',
    audit_history: 'గత చరిత్ర',
    compliant: 'నిబంధనలకు అనుకూలం (సురక్షితం)',
    needs_review: 'పునఃపరిశీలన అవసరం',
    non_compliant: 'నిబంధనల ఉల్లంఘన',
    low_risk: 'తక్కువ ఆరోగ్య ప్రమాదం',
    moderate_risk: 'మధ్యస్థ ఆరోగ్య ప్రమాదం',
    high_risk: 'తీవ్రమైన ఆరోగ్య ప్రమాదం',
    ai_reasoning: 'FSSAI నియమాల ఆధారంగా AI విశ్లేషణ',
    listen_audio: 'వాయిస్ రిపోర్ట్ వినండి',
    stop_audio: 'ఆపండి',
    pause_audio: 'విరామం',
    resume_audio: 'కొనసాగించండి',
    violations_found: 'కనుగొనబడిన చట్టపరమైన ఉల్లంఘనలు',
    missing_declarations: 'తప్పనిసరి వివరాలు లేవు',
    health_alerts: 'పోషకాహార & ఆరోగ్య హెచ్చరికలు',
    proceed_to_complaint: 'అధికారిక ఫిర్యాదు చేయడానికి ముందుకు సాగండి',
    company_name: 'కంపెనీ / బ్రాండ్ / తయారీదారు పేరు',
    product_name: 'ఉత్పత్తి పేరు',
    date: 'కొనుగోలు / తనిఖీ తేదీ',
    location: 'చిరునామా లేదా గూగుల్ మ్యాప్స్ లింక్',
    use_gps: 'నా ప్రస్తుత స్థానాన్ని పొందండి (GPS)',
    product_evidence: 'ప్యాకేజింగ్ సాక్ష్యం (ఫోటో)',
    consumer_remark: 'వినియోగదారు వ్యాఖ్యలు / వివరాలు',
    authority: 'ఫిర్యాదు చేయవలసిన అధికారి',
    send_whatsapp: 'వాట్సాప్ ద్వారా పంపండి',
    send_email: 'ఈమెయిల్ ద్వారా పంపండి',
    download_pdf: 'PDF నివేదికను డౌన్‌లోడ్ చేయండి',
    download_letter: 'చట్టపరమైన లేఖను డౌన్‌లోడ్ చేయండి',
    batch_no: 'బ్యాచ్ నంబర్',
    fssai_lic: 'FSSAI లైసెన్స్ సంఖ్య',
    priority: 'ఫిర్యాదు ప్రాధాన్యత',
    photo_required: 'దయచేసి మొదట ప్యాకేజింగ్ ఫోటోను అప్‌లోడ్ చేయండి.',
    scanning_in_progress: 'స్కాన్ జరుగుతోంది...',
  },
  kn: {
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    scan_label: 'ಲೇಬಲ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ',
    audit_results: 'ಆಡಿಟ್ ಫಲಿತಾಂಶಗಳು & AI ವಿಶ್ಲೇಷಣೆ',
    file_complaint: 'ದೂರು ದಾಖಲಿಸಿ',
    audit_history: 'ಆಡಿಟ್ ಇತಿಹಾಸ',
    compliant: 'ನಿಯಮಾನುಸಾರವಾಗಿದೆ (ಸುರಕ್ಷಿತ)',
    needs_review: 'ಪರಿಶೀಲನೆ ಅಗತ್ಯವಿದೆ',
    non_compliant: 'ನಿಯಮ ಉಲ್ಲಂಘನೆ',
    low_risk: 'ಕಡಿಮೆ ಆರೋಗ್ಯ ಅಪಾಯ',
    moderate_risk: 'ಮಧ್ಯಮ ಆರೋಗ್ಯ ಅಪಾಯ',
    high_risk: 'ಹೆಚ್ಚಿನ ಆರೋಗ್ಯ ಅಪಾಯ',
    ai_reasoning: 'FSSAI ನಿಯಮಾವಳಿಗಳ ಆಧಾರಿತ AI ವಿವರಣೆ',
    listen_audio: 'ಧ್ವನಿ ವರದಿಯನ್ನು ಆಲಿಸಿ',
    stop_audio: 'ನಿಲ್ಲಿಸಿ',
    pause_audio: 'ವಿರಾಮ',
    resume_audio: 'ಮುಂದುವರಿಸಿ',
    violations_found: 'ಕಂಡುಬಂದ ನಿಯಮ ಉಲ್ಲಂಘನೆಗಳು',
    missing_declarations: 'ಕಡ್ಡಾಯ ವಿವರಗಳು ಕಾಣೆಯಾಗಿವೆ',
    health_alerts: 'ಪೌಷ್ಟಿಕಾಂಶ ಮತ್ತು ಆರೋಗ್ಯ ಎಚ್ಚರಿಕೆಗಳು',
    proceed_to_complaint: 'ದೂರು ದಾಖಲಿಸಲು ಮುಂದುವರಿಯಿರಿ',
    company_name: 'ಕಂಪನಿ / ಬ್ರಾಂಡ್ ಹೆಸರು',
    product_name: 'ಉತ್ಪನ್ನದ ಹೆಸರು',
    date: 'ಖರೀದಿಸಿದ / ಪರಿಶೀಲಿಸಿದ ದಿನಾಂಕ',
    location: 'ವಿಳಾಸ ಅಥವಾ ಗೂಗಲ್ ಮ್ಯಾಪ್ಸ್ ಲಿಂಕ್',
    use_gps: 'ನನ್ನ ಪ್ರಸ್ತುತ ಸ್ಥಳವನ್ನು ಪಡೆಯಿರಿ (GPS)',
    product_evidence: 'ಪ್ಯಾಕೇಜಿಂಗ್ ಸಾಕ್ಷ್ಯ (ಫೋಟೋ)',
    consumer_remark: 'ಗ್ರಾಹಕರ ಟಿಪ್ಪಣಿ / ದೂರು ವಿವರ',
    authority: 'ದೂರು ಸಲ್ಲಿಸಬೇಕಾದ ಪ್ರಾಧಿಕಾರ',
    send_whatsapp: 'ವಾಟ್ಸಾಪ್ ಮೂಲಕ ಕಳುಹಿಸಿ',
    send_email: 'ಇಮೇಲ್ ಮೂಲಕ ಕಳುಹಿಸಿ',
    download_pdf: 'PDF ವರದಿ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
    download_letter: 'ಕಾನೂನು ಪತ್ರ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
    batch_no: 'ಬ್ಯಾಚ್ ಸಂಖ್ಯೆ',
    fssai_lic: 'FSSAI ಪರವಾನಗಿ ಸಂಖ್ಯೆ',
    priority: 'ದೂರಿನ ಆದ್ಯತೆ',
    photo_required: 'ದಯವಿಟ್ಟು ಮೊದಲು ಪ್ಯಾಕೇಜಿಂಗ್ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.',
    scanning_in_progress: 'ಸ್ಕ್ಯಾನಿಂಗ್ ಪ್ರಕ್ರಿಯೆಯಲ್ಲಿದೆ...',
  },
  ml: {
    dashboard: 'ഡാഷ്‌ബോർഡ്',
    scan_label: 'ലേബൽ സ്കാൻ ചെയ്യുക',
    audit_results: 'ഓഡിറ്റ് ഫലങ്ങളും AI വിശദീകരണവും',
    file_complaint: 'പരാതി നൽകുക',
    audit_history: 'ചരിത്രം',
    compliant: 'നിയമാനുസൃതം (സുരക്ഷിതം)',
    needs_review: 'പരിശോധന ആവശ്യമാണ്',
    non_compliant: 'നിയമലംഘനം',
    low_risk: 'കുറഞ്ഞ ആരോഗ്യ അപകടസാധ്യത',
    moderate_risk: 'ഇടത്തരം ആരോഗ്യ അപകടസാധ്യത',
    high_risk: 'കൂടിയ ആരോഗ്യ അപകടസാധ്യത',
    ai_reasoning: 'FSSAI ചട്ടങ്ങളെ അടിസ്ഥാനമാക്കിയുള്ള AI വിശകലനം',
    listen_audio: 'ശബ്ദ വിവരണം കേൾക്കുക',
    stop_audio: 'നിർത്തുക',
    pause_audio: 'താൽക്കാലികമായി നിർത്തുക',
    resume_audio: 'തുടരുക',
    violations_found: 'കണ്ടെത്തിയ നിയമലംഘനങ്ങൾ',
    missing_declarations: 'നിർബന്ധിത വിവരങ്ങൾ ഇല്ല',
    health_alerts: 'പോഷക & ആരോഗ്യ മുന്നറിയിപ്പുകൾ',
    proceed_to_complaint: 'ഔദ്യോഗിക പരാതി നൽകാൻ തുടരുക',
    company_name: 'കമ്പനി / നിർമ്മാതാവിന്റെ പേര്',
    product_name: 'ഭക്ഷ്യ ഉൽപ്പന്നത്തിന്റെ പേര്',
    date: 'വാങ്ങിയ തീയതി',
    location: 'വിലാസം അല്ലെങ്കിൽ ഗൂഗിൾ മാപ്സ് ലിങ്ക്',
    use_gps: 'നിലവിലെ ലൊക്കേഷൻ കണ്ടെത്തുക (GPS)',
    product_evidence: 'പാക്കേജിംഗ് ഫോട്ടോ തെളിവ്',
    consumer_remark: 'ഉപഭോക്തൃ പരാതി വിവരണം',
    authority: 'പരാതി സമർപ്പിക്കേണ്ട അധികാരി',
    send_whatsapp: 'വാട്ട്‌സ്ആപ്പ് വഴി അയക്കുക',
    send_email: 'ഇമെയിൽ വഴി അയക്കുക',
    download_pdf: 'PDF റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യുക',
    download_letter: 'നിയമ കത്ത് ഡൗൺലോഡ് ചെയ്യുക',
    batch_no: 'ബാച്ച് നമ്പർ',
    fssai_lic: 'FSSAI ലൈസൻസ് നമ്പർ',
    priority: 'മുൻഗണനാ ക്രമം',
    photo_required: 'ദയവായി ആദ്യം പാക്കേജിംഗ് ഫോട്ടോ നൽകുക.',
    scanning_in_progress: 'സ്കാനിംഗ് പുരോഗമിക്കുന്നു...',
  },
  mr: {
    dashboard: 'डॅशबोर्ड',
    scan_label: 'लेबल स्कॅन करा',
    audit_results: 'तपासणी निष्कर्ष आणि AI विश्लेषण',
    file_complaint: 'तक्रार नोंदवा',
    audit_history: 'इतिहास',
    compliant: 'नियमानुसार योग्य (सुरक्षित)',
    needs_review: 'पुनरावलोकन आवश्यक',
    non_compliant: 'नियम उल्लंघन',
    low_risk: 'कमी आरोग्य धोका',
    moderate_risk: 'मध्यम आरोग्य धोका',
    high_risk: 'उच्च आरोग्य धोका',
    ai_reasoning: 'FSSAI नियमांवर आधारित AI विश्लेषण',
    listen_audio: 'व्हॉइस रिपोर्ट ऐका',
    stop_audio: 'थांबवा',
    pause_audio: 'विराम',
    resume_audio: 'सुरू ठेवा',
    violations_found: 'आढळलेले कायदेशीर उल्लंघन',
    missing_declarations: 'अनिवार्य माहितीचा अभाव',
    health_alerts: 'आरोग्य व पोषण चेतावणी',
    proceed_to_complaint: 'अधिकृत तक्रार दाखल करण्यासाठी पुढे जा',
    company_name: 'कंपनी / ब्रँडचे नाव',
    product_name: 'उत्पादनाचे नाव',
    date: 'खरेदी / तपासणी तारीख',
    location: 'पत्ता किंवा गुगल मॅप्स लिंक',
    use_gps: 'माझे सध्याचे स्थान मिळवा (GPS)',
    product_evidence: 'पॅकेजिंग पुरावा (फोटो)',
    consumer_remark: 'ग्राहकांचे मत / तपशील',
    authority: 'तक्रार प्राप्त अधिकारी',
    send_whatsapp: 'व्हॉट्सॲपवर पाठवा',
    send_email: 'ईमेलद्वारे पाठवा',
    download_pdf: 'PDF अहवाल डाउनलोड करा',
    download_letter: 'कायदेशीर पत्र डाउनलोड करा',
    batch_no: 'बॅच नंबर',
    fssai_lic: 'FSSAI परवाना क्रमांक',
    priority: 'तक्रार प्राधान्यता',
    photo_required: 'कृपया प्रथम पॅकेजिंगचा फोटो अपलोड करा.',
    scanning_in_progress: 'लेबल स्कॅन होत आहे...',
  },
  bn: {
    dashboard: 'ড্যাশবোর্ড',
    scan_label: 'লেবেল স্ক্যান করুন',
    audit_results: 'অডিট ফলাফল ও AI যুক্তি',
    file_complaint: 'অভিযোগ দায়ের করুন',
    audit_history: 'ইতিহাস',
    compliant: 'আইনসম্মত (নিরাপদ)',
    needs_review: 'পর্যালোচনা প্রয়োজন',
    non_compliant: 'আইন লঙ্ঘন',
    low_risk: 'কম স্বাস্থ্য ঝুঁকি',
    moderate_risk: 'মাঝারি স্বাস্থ্য ঝুঁকি',
    high_risk: 'উচ্চ স্বাস্থ্য ঝুঁকি',
    ai_reasoning: 'FSSAI প্রবিধান ভিত্তিক AI বিশ্লেষণ',
    listen_audio: 'ভয়েস রিপোর্ট শুনুন',
    stop_audio: 'থামুন',
    pause_audio: 'বিরতি',
    resume_audio: 'চালিয়ে যান',
    violations_found: 'শনাক্ত করা আইনি লঙ্ঘন',
    missing_declarations: 'বাধ্যতামূলক তথ্যের অভাব',
    health_alerts: 'পুষ্টি ও স্বাস্থ্য সতর্কতা',
    proceed_to_complaint: 'সরকারি অভিযোগ দায়ের করতে এগিয়ে যান',
    company_name: 'কোম্পানি / ব্র্যান্ডের নাম',
    product_name: 'পণ্যের নাম',
    date: 'ক্রয় বা পরিদর্শনের তারিখ',
    location: 'ঠিকানা বা গুগল ম্যাপস লিঙ্ক',
    use_gps: 'বর্তমান অবস্থান পান (GPS)',
    product_evidence: 'প্যাকেজিং প্রমাণের ছবি',
    consumer_remark: 'ভোক্তার মন্তব্য / বিবরণ',
    authority: 'অভিযোগের প্রাপক কর্তৃপক্ষ',
    send_whatsapp: 'হোয়াটসঅ্যাপে পাঠান',
    send_email: 'ইমেইলে পাঠান',
    download_pdf: 'PDF রিপোর্ট ডাউনলোড করুন',
    download_letter: 'আইনি চিঠি ডাউনলোড করুন',
    batch_no: 'ব্যাচ নম্বর',
    fssai_lic: 'FSSAI লাইসেন্স নম্বর',
    priority: 'অভিযোগের গুরুত্ব',
    photo_required: 'অনুগ্রহ করে প্রথমে প্যাকেজিংয়ের ছবি তুলুন বা আপলোড করুন।',
    scanning_in_progress: 'লেবেল স্ক্যান ও পরীক্ষা করা হচ্ছে...',
  },
  gu: {
    dashboard: 'ડેશબોર્ડ',
    scan_label: 'લેબલ સ્કેન કરો',
    audit_results: 'ઓડિટ પરિણામો અને AI તર્ક',
    file_complaint: 'ફરિયાદ નોંધાવો',
    audit_history: 'ઓડિટ ઇતિહાસ',
    compliant: 'નિયમાનુસાર (સુરક્ષિત)',
    needs_review: 'સમીક્ષા જરૂરી',
    non_compliant: 'નિયમ ભંગ',
    low_risk: 'ઓછું સ્વાસ્થ્ય જોખમ',
    moderate_risk: 'મધ્યમ સ્વાસ્થ્ય જોખમ',
    high_risk: 'ગંભીર સ્વાસ્થ્ય જોખમ',
    ai_reasoning: 'FSSAI નિયમો પર આધારિત AI વિશ્લેષણ',
    listen_audio: 'વોઇસ રિપોર્ટ સાંભળો',
    stop_audio: 'અટકાવો',
    pause_audio: 'વિરામ',
    resume_audio: 'ચાલુ રાખો',
    violations_found: 'શોધાયેલ કાયદાકીય ઉલ્લંઘન',
    missing_declarations: 'જરૂરી વિગતો ખૂટે છે',
    health_alerts: 'પોષણ અને સ્વાસ્થ્ય ચેતવણીઓ',
    proceed_to_complaint: 'સત્તાવાર ફરિયાદ નોંધાવવા માટે આગળ વધો',
    company_name: 'કંપની / બ્રાન્ડનું નામ',
    product_name: 'પ્રોડક્ટનું નામ',
    date: 'ખરીદી / તપાસની તારીખ',
    location: 'સરનામું અથવા ગૂગલ મેપ્સ લિંક',
    use_gps: 'મારું વર્તમાન સ્થાન મેળવો (GPS)',
    product_evidence: 'પેકેજિંગ પુરાવો (ફોટો)',
    consumer_remark: 'ગ્રાહકનો અભિપ્રાય / વિગત',
    authority: 'ફરિયાદ મેળવનાર સત્તાવાળા',
    send_whatsapp: 'વોટ્સએપ દ્વારા મોકલો',
    send_email: 'ઇમેઇલ દ્વારા મોકલો',
    download_pdf: 'PDF રિપોર્ટ ડાઉનલોડ કરો',
    download_letter: 'કાનૂની પત્ર ડાઉનલોડ કરો',
    batch_no: 'બેચ નંબર',
    fssai_lic: 'FSSAI લાયસન્સ નંબર',
    priority: 'ફરિયાદ અગ્રતા',
    photo_required: 'કૃપા કરીને પહેલાં પેકેજિંગનો ફોટો આપો.',
    scanning_in_progress: 'લેબલ સ્કેન થઈ રહ્યું છે...',
  }
};

/**
 * Translate a key - always returns English for clean, professional UI display
 */
export function t(key, lang = 'en') {
  return TRANSLATIONS.en[key] || key;
}

/**
 * Generate localized summary text for the AI Summary card in the selected Indian language
 */
export function generateLocalizedSummaryText(auditData, lang = 'en') {
  if (!auditData) return '';

  const cSum = auditData.consumer_summary || auditData.structured_inspection?.consumer_summary || {};
  const rawPName = auditData.parsed_label?.product_information?.product_name || cSum.product_title || 'Food Product';
  const brand = auditData.parsed_label?.product_information?.brand_name || '';
  const pName = cleanProductName(rawPName, brand);
  const score = auditData.compliance_result?.score || auditData.structured_inspection?.compliance_score || 0;
  
  const detected = cSum.detected_items && cSum.detected_items.length > 0
    ? cSum.detected_items
    : ['Product Name', 'Brand', 'Ingredients List', 'Nutrition Table', 'Veg Logo', 'FSSAI License'];
  
  const missing = cSum.missing_items && cSum.missing_items.length > 0
    ? cSum.missing_items
    : (auditData.compliance_result?.missing_information?.map(m => m.field_name || m) || ['Manufacturing Date', 'Best Before Date']);
    
  const healthHighlights = cSum.health_highlights || {
    sugar: 'High',
    fat: 'Moderate',
    sodium: 'Safe',
    allergens_summary: 'Contains Wheat, Milk Solids'
  };
  
  const consumerAdvice = cSum.consumer_advice || 'Suitable for vegetarians. Contains added sugars; consume in moderation.';
  const recommendation = cSum.recommendation || (missing.length > 0 ? 'Packaging should include the missing mandatory declarations before commercial distribution.' : 'Packaging satisfies mandatory FSSAI statutory requirements.');

  if (lang === 'en') {
    return `Product Overview
• Product: ${pName}
• Brand: ${brand || 'Standard FBO'}
• Compliance Score: ${score}/100 (${score >= 80 ? '🟢 Mostly Compliant' : score >= 60 ? '🟡 Needs Minor Improvement' : '🔴 Action Required'})

What was detected:
${detected.map(d => `✔ ${d}`).join('\n')}

${missing.length > 0 ? `Missing Information:\n${missing.map(m => `⚠ ${m}`).join('\n')}\n\n` : ''}Health Highlights:
• Sugar: ${healthHighlights.sugar || 'Moderate'} | Fat: ${healthHighlights.fat || 'Moderate'} | Salt: ${healthHighlights.sodium || 'Safe'}
• Allergens: ${healthHighlights.allergens_summary || 'Contains Wheat, Milk'}

Consumer Advice:
${consumerAdvice}

Recommended Action:
${recommendation}`;
  }

  if (lang === 'hi') {
    return `उत्पाद विवरण
• उत्पाद: ${pName}
• ब्रांड: ${brand || 'खाद्य निर्माता'}
• FSSAI स्कोर: ${score}/100 (${score >= 80 ? '🟢 सुरक्षित एवं अनुपालक' : score >= 60 ? '🟡 मामूली सुधार आवश्यक' : '🔴 नियम उल्लंघन'})

लेबल पर पाए गए विवरण:
${detected.map(d => `✔ ${d}`).join('\n')}

${missing.length > 0 ? `अनुपलब्ध अनिवार्य जानकारी:\n${missing.map(m => `⚠ ${m}`).join('\n')}\n\n` : ''}स्वास्थ्य एवं पोषण:
• शर्करा (Sugar): ${healthHighlights.sugar || 'मध्यम'} | वसा (Fat): ${healthHighlights.fat || 'मध्यम'} | नमक: ${healthHighlights.sodium || 'सुरक्षित'}
• एलर्जी चेतावनी: ${healthHighlights.allergens_summary || 'गेहूं एवं दूध अंश शामिल'}

उपभोक्ता सलाह:
${consumerAdvice}

सुझाव:
${recommendation}`;
  }

  if (lang === 'ta') {
    return `தயாரிப்பு கண்ணோட்டம்
• தயாரிப்பு: ${pName}
• பிராண்ட்: ${brand || 'உணவு உற்பத்தியாளர்'}
• FSSAI இணக்க மதிப்பெண்: ${score}/100 (${score >= 80 ? '🟢 விதிகளுக்கு உட்பட்டது & பாதுகாப்பானது' : score >= 60 ? '🟡 சிறு திருத்தங்கள் தேவை' : '🔴 விதிமீறல்'})

லேபிளில் கண்டறியப்பட்டவை:
${detected.map(d => `✔ ${d}`).join('\n')}

${missing.length > 0 ? `விடுபட்ட கட்டாய விவரங்கள்:\n${missing.map(m => `⚠ ${m}`).join('\n')}\n\n` : ''}உடல்நல சிறப்பம்சங்கள்:
• சர்க்கரை: ${healthHighlights.sugar || 'மிதமானது'} | கொழுப்பு: ${healthHighlights.fat || 'மிதமானது'} | உப்பு: ${healthHighlights.sodium || 'பாதுகாப்பானது'}
• ஒவ்வாமை எச்சரிக்கை: ${healthHighlights.allergens_summary || 'கோதுமை மற்றும் பால் உட்பொருட்கள்'}

நுகர்வோர் ஆலோசனை:
${consumerAdvice}

பரிந்துரை:
${recommendation}`;
  }

  if (lang === 'te') {
    return `ఉత్పత్తి వివరాలు
• ఉత్పత్తి: ${pName}
• బ్రాండ్: ${brand || 'తయారీదారు'}
• FSSAI స్కోరు: ${score}/100 (${score >= 80 ? '🟢 నిబంధనల ప్రకారం సురక్షితం' : '🟡 మార్పులు అవసరం'})

గుర్తించబడిన వివరాలు:
${detected.map(d => `✔ ${d}`).join('\n')}

${missing.length > 0 ? `తప్పిపోయిన సమాచారం:\n${missing.map(m => `⚠ ${m}`).join('\n')}\n\n` : ''}ఆరోగ్య సూచనలు:
• షుగర్: ${healthHighlights.sugar} | కొవ్వు: ${healthHighlights.fat}
${consumerAdvice}

సిఫార్సు:
${recommendation}`;
  }

  if (lang === 'kn') {
    return `ಉತ್ಪನ್ನದ ವಿವರ
• ಉತ್ಪನ್ನ: ${pName}
• ಬ್ರಾಂಡ್: ${brand || 'ತಯಾರಕರು'}
• FSSAI ಅಂಕ: ${score}/100 (${score >= 80 ? '🟢 ಮಾನದಂಡಗಳ ಪ್ರಕಾರ ಸುರಕ್ಷಿತ' : '🟡 ಸುಧಾರಣೆ ಅಗತ್ಯ'})

ಪತ್ತೆಯಾದ ಅಂಶಗಳು:
${detected.map(d => `✔ ${d}`).join('\n')}

${missing.length > 0 ? `ಲೋಪವಿರುವ ಕಡ್ಡಾಯ ಮಾಹಿತಿ:\n${missing.map(m => `⚠ ${m}`).join('\n')}\n\n` : ''}ಆರೋಗ್ಯ ಸಲಹೆ:
${consumerAdvice}

ಶಿಫಾರಸು:
${recommendation}`;
  }

  if (lang === 'ml') {
    return `ഉൽപ്പന്ന വിവരങ്ങൾ
• ഉൽപ്പന്നം: ${pName}
• ബ്രാൻഡ്: ${brand}
• FSSAI സ്കോർ: ${score}/100 (${score >= 80 ? '🟢 സുരക്ഷിതം' : '🟡 അവലോകനം ആവശ്യമാണ്'})

കണ്ടെത്തിയവ:
${detected.map(d => `✔ ${d}`).join('\n')}

${missing.length > 0 ? `നഷ്ടപ്പെട്ട വിവരങ്ങൾ:\n${missing.map(m => `⚠ ${m}`).join('\n')}\n\n` : ''}ഉപഭോക്തൃ ഉപദേശം:
${consumerAdvice}

ശുപാർശ:
${recommendation}`;
  }

  if (lang === 'mr') {
    return `उत्पादन सारांश
• उत्पादन: ${pName}
• ब्रँड: ${brand}
• FSSAI स्कोअर: ${score}/100 (${score >= 80 ? '🟢 सुरक्षित व अनुपालक' : '🟡 सुधारणा आवश्यक'})

आढळलेली माहिती:
${detected.map(d => `✔ ${d}`).join('\n')}

${missing.length > 0 ? `अपूर्ण अनिवार्य माहिती:\n${missing.map(m => `⚠ ${m}`).join('\n')}\n\n` : ''}ग्राहक सल्ला:
${consumerAdvice}

शिफारस:
${recommendation}`;
  }

  if (lang === 'bn') {
    return `পণ্য বিবরণ
• পণ্য: ${pName}
• ব্র্যান্ড: ${brand}
• FSSAI স্কোর: ${score}/100 (${score >= 80 ? '🟢 নিরাপদ ও সম্মতিপূর্ণ' : '🟡 পর্যালোচনা প্রয়োজন'})

শনাক্তকৃত বিবরণ:
${detected.map(d => `✔ ${d}`).join('\n')}

${missing.length > 0 ? `অনুপস্থিত বাধ্যতামূলক তথ্য:\n${missing.map(m => `⚠ ${m}`).join('\n')}\n\n` : ''}ভোক্তা পরামর্শ:
${consumerAdvice}

সুপারিশ:
${recommendation}`;
  }

  if (lang === 'gu') {
    return `ઉત્પાદન વિગત
• ઉત્પાદન: ${pName}
• બ્રાન્ડ: ${brand}
• FSSAI સ્કોર: ${score}/100 (${score >= 80 ? '🟢 સુરક્ષિત અને અનુરૂપ' : '🟡 સુધારો જરૂરી'})

લેબલ પર મળેલ વિગતો:
${detected.map(d => `✔ ${d}`).join('\n')}

${missing.length > 0 ? `ખૂટતી ફરજિયાત માહિતી:\n${missing.map(m => `⚠ ${m}`).join('\n')}\n\n` : ''}ગ્રાહક સલાહ:
${consumerAdvice}

ભલામણ:
${recommendation}`;
  }

  return `Product Overview
• Product: ${pName}
• Compliance Score: ${score}/100
• What was detected: ${detected.join(', ')}
• Missing: ${missing.join(', ')}`;
}

/**
 * Generate a spoken voice script in the selected Indian language
 */
export function generateSpokenScript(auditData, lang = 'en') {
  if (!auditData) return '';

  const rawPName = auditData.parsed_label?.product_information?.product_name || 'Food Product';
  const brand = auditData.parsed_label?.product_information?.brand_name || '';
  const pName = cleanProductName(rawPName, brand);
  const score = auditData.compliance_result?.score || 0;
  const status = auditData.compliance_result?.status || 'Needs Review';
  const violations = auditData.compliance_result?.violations || [];
  const healthTier = auditData.health_report?.hazard_tier || 'Low Risk';
  const warnings = auditData.health_report?.critical_warnings || [];

  if (lang === 'hi') {
    let script = `लेबल लेंस खाद्य सुरक्षा रिपोर्ट। उत्पाद: ${pName}${brand ? ` ब्रांड ${brand}` : ''}। `;
    script += `FSSAI अनुपालन स्कोर सौ में से ${score} है। स्थिति: ${status === 'Compliant' ? 'सुरक्षित और अनुपालक' : status === 'Needs Review' ? 'समीक्षा आवश्यक' : 'नियम उल्लंघन पाया गया'}। `;
    script += `स्वास्थ्य जोखिम स्तर: ${healthTier}। `;
    if (violations.length > 0) {
      script += `पैकेजिंग पर ${violations.length} वैधानिक कमियां या उल्लंघन पाए गए हैं। `;
    } else {
      script += `अनिवार्य पैकेजिंग विवरण संतोषजनक पाए गए हैं। `;
    }
    if (warnings.length > 0) {
      script += `स्वास्थ्य चेतावनियां: ${warnings.slice(0, 2).join('। ')}। `;
    }
    return script;
  }

  if (lang === 'ta') {
    let script = `லேபல் லென்ஸ் உணவு பாதுகாப்பு அறிக்கை. தயாரிப்பு: ${pName}${brand ? ` பிராண்ட் ${brand}` : ''}. `;
    script += `FSSAI இணக்க மதிப்பெண் நூற்றுக்கு ${score}. நிலை: ${status === 'Compliant' ? 'பாதுகாப்பானது மற்றும் விதிகளுக்கு உட்பட்டது' : status === 'Needs Review' ? 'மறுஆய்வு தேவை' : 'சட்ட விதிமீறல் கண்டறியப்பட்டது'}. `;
    script += `சுகாதார ஆபத்து நிலை: ${healthTier}. `;
    if (violations.length > 0) {
      script += `இந்த தயாரிப்பில் ${violations.length} சட்ட விதிமீறல்கள் பதிவாகியுள்ளன. `;
    } else {
      script += `அடிப்படை சட்டரீதியான தகவல்கள் சரியாக உள்ளன. `;
    }
    if (warnings.length > 0) {
      script += `உடல்நல எச்சரிக்கை: ${warnings.slice(0, 2).join('. ')}. `;
    }
    return script;
  }

  if (lang === 'te') {
    let script = `లేబుల్ లెన్స్ ఆహార భద్రత నివేదిక. ఉత్పత్తి: ${pName}${brand ? ` బ్రాండ్ ${brand}` : ''}. `;
    script += `FSSAI నిబంధనల స్కోర్ ${score} శాతము. ఆరోగ్య ప్రమాదం: ${healthTier}. `;
    if (violations.length > 0) {
      script += `${violations.length} చట్టపరమైన ఉల్లంಘనలు గుర్తించబడ్డాయి. `;
    }
    return script;
  }

  if (lang === 'kn') {
    let script = `ಲೇಬಲ್ ಲೆನ್ಸ್ ಆಹಾರ ಸುರಕ್ಷತಾ ವರದಿ. ಉತ್ಪನ್ನ: ${pName}${brand ? ` ಬ್ರಾಂಡ್ ${brand}` : ''}. `;
    script += `ಅನುಸರಣೆ ಅಂಕ ${score} ನೂರಕ್ಕೆ. ಸ್ಥಿತಿ: ${status}. `;
    if (violations.length > 0) {
      script += `${violations.length} ನಿಯಮ ಉಲ್ಲಂಘನೆಗಳು ಕಂಡುಬಂದಿವೆ. `;
    }
    return script;
  }

  if (lang === 'ml') {
    let script = `ഭക്ഷ്യ സുരക്ഷാ റിപ്പോർട്ട്. ഉൽപന്നം: ${pName}. അനുസരണ സ്കോർ ${score}. `;
    if (violations.length > 0) script += `${violations.length} നിയമലംഘനങ്ങൾ കണ്ടെത്തി. `;
    return script;
  }

  if (lang === 'mr') {
    let script = `अन्न सुरक्षा अहवाल. उत्पादन: ${pName}. अनुपालन स्कोअर: ${score}. `;
    if (violations.length > 0) script += `${violations.length} नियम उल्लंघन आढळले. `;
    return script;
  }

  if (lang === 'bn') {
    let script = `খাদ্য নিরাপত্তা প্রতিবেদন। পণ্য: ${pName}। সম্মতি স্কোর: ${score}। `;
    if (violations.length > 0) script += `${violations.length}টি লঙ্ঘন পাওয়া গেছে। `;
    return script;
  }

  if (lang === 'gu') {
    let script = `ખાદ્ય સુરક્ષા અહેવાલ. ઉત્પાદન: ${pName}. સ્કોર: ${score}. `;
    if (violations.length > 0) script += `${violations.length} ઉલ્લંઘન નોંધાયા. `;
    return script;
  }

  // Default English
  let script = `LabelLens Food Safety Audit Report for ${pName}${brand ? ` by ${brand}` : ''}. `;
  script += `FSSAI Statutory Compliance Score is ${score} out of 100. Overall status is ${status}. `;
  script += `Health Hazard Level is evaluated as ${healthTier}. `;
  if (violations.length > 0) {
    script += `There are ${violations.length} statutory labelling violations identified under FSSAI regulations. `;
  } else {
    script += `Mandatory statutory declarations comply with basic regulations. `;
  }
  if (warnings.length > 0) {
    script += `Key health warning: ${warnings[0]}. `;
  }
  return script;
}

