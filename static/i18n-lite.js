// Hindi for the profile, form, institute and privacy pages.
// Uses the same saarthi_lang setting as the home page. Translates whole text nodes and attributes by exact
// match, so student values, exam names and official labels are never changed.
(function () {
  const HI = {
    // header, footer, shared
    "Check a form": "फ़ॉर्म जाँचें",
    "My profile": "मेरी प्रोफ़ाइल",
    "Institutes": "संस्थान",
    "How it works": "यह कैसे काम करता है",
    "Your activity": "आपकी गतिविधि",
    "Privacy and terms": "गोपनीयता और शर्तें",
    "Not an official NTA/ICAI/UPSC service. Always confirm on the official site.": "यह NTA/ICAI/UPSC की आधिकारिक सेवा नहीं है। हमेशा आधिकारिक साइट पर पुष्टि करें।",
    "Loading…": "लोड हो रहा है…",
    "Continue": "आगे बढ़ें",
    "Not now": "अभी नहीं",
    "Open": "खोलें",
    "Delete": "हटाएँ",
    "Replace": "बदलें",
    "Upload": "अपलोड करें",
    "Copied": "कॉपी हो गया",
    "Copy link": "लिंक कॉपी करें",
    "Saved": "सेव हो गया",
    "Not saved": "सेव नहीं है",
    "Source": "स्रोत",
    "Sign out": "साइन आउट",
    "Signed in as": "साइन इन:",
    "complete": "पूरा",
    // sign in
    "My SAARTHI profile": "मेरी सारथी प्रोफ़ाइल",
    "Fill your details once. Use them for every form.": "अपनी जानकारी एक बार भरें। हर फ़ॉर्म में काम आएगी।",
    "Sign in to save your profile. SAARTHI pre-fills each exam form from it, checks it against the official rules, and fills the official site for you to review.": "प्रोफ़ाइल सेव करने के लिए साइन इन करें। सारथी इसी से हर परीक्षा का फ़ॉर्म पहले से भरता है, आधिकारिक नियमों से जाँचता है, और आधिकारिक साइट पर भर देता है ताकि आप जाँच सकें।",
    "Email me a sign-in link": "मुझे साइन-इन लिंक ईमेल करें",
    "Continue with Google": "Google से जारी रखें",
    "No password. Checking a form without signing in still works on the home page.": "पासवर्ड की ज़रूरत नहीं। बिना साइन इन किए फ़ॉर्म जाँचना होम पेज पर अब भी काम करता है।",
    "Check your inbox for a sign-in link. Open it on this device.": "साइन-इन लिंक के लिए अपना ईमेल देखें। इसे इसी डिवाइस पर खोलें।",
    "Sign in to continue": "आगे बढ़ने के लिए साइन इन करें",
    "Could not send the link: ": "लिंक नहीं भेजा जा सका: ",
    "Could not load your account: ": "आपका खाता लोड नहीं हो सका: ",
    "Google sign-in did not finish: ": "Google साइन-इन पूरा नहीं हुआ: ",
    // consent
    "How SAARTHI uses your data": "सारथी आपके डेटा का उपयोग कैसे करता है",
    "What we save:": "हम क्या सेव करते हैं:",
    "your email, the profile you type, the exams you track, and (only if you turn it on) your photo, signature and marksheet.": "आपका ईमेल, आपकी भरी प्रोफ़ाइल, आपकी ट्रैक की गई परीक्षाएँ, और (केवल आपके चालू करने पर) आपकी फ़ोटो, हस्ताक्षर और मार्कशीट।",
    "Why:": "क्यों:",
    "to pre-fill and check your exam forms and remind you of deadlines. Nothing else.": "आपके परीक्षा फ़ॉर्म पहले से भरने, जाँचने और अंतिम तिथियाँ याद दिलाने के लिए। और किसी काम के लिए नहीं।",
    "Your control:": "आपका नियंत्रण:",
    "download or delete everything at any time from this page.": "इस पेज से कभी भी सब कुछ डाउनलोड करें या हटाएँ।",
    "Never:": "कभी नहीं:",
    "we don't sell your data, show ads, or ask for your Aadhaar number or image.": "हम आपका डेटा नहीं बेचते, विज्ञापन नहीं दिखाते, और आपका आधार नंबर या उसकी फ़ोटो नहीं माँगते।",
    "Full privacy notice": "पूरी गोपनीयता सूचना",
    "I agree to SAARTHI saving my details for the purpose above.": "मैं ऊपर बताए उद्देश्य के लिए सारथी को अपनी जानकारी सेव करने की सहमति देता/देती हूँ।",
    "Save my photo, signature and marksheet so forms can be filled in one tap (optional).": "मेरी फ़ोटो, हस्ताक्षर और मार्कशीट सेव करें ताकि फ़ॉर्म एक टैप में भरें (वैकल्पिक)।",
    "Email me exam deadlines and new notifications (optional).": "मुझे परीक्षा की अंतिम तिथियाँ और नई अधिसूचनाएँ ईमेल करें (वैकल्पिक)।",
    "I am under 18.": "मेरी उम्र 18 साल से कम है।",
    "Parent or guardian's email": "माता-पिता या अभिभावक का ईमेल",
    "My parent or guardian has agreed to this.": "मेरे माता-पिता या अभिभावक इसके लिए सहमत हैं।",
    // profile groups and fields
    "Your profile": "आपकी प्रोफ़ाइल",
    "Profile": "प्रोफ़ाइल",
    "Profile completion": "प्रोफ़ाइल कितनी पूरी है",
    "Type names exactly as printed on your Class 10 certificate. Every exam form is filled from here.": "नाम ठीक वैसे ही लिखें जैसे आपके कक्षा 10 के प्रमाणपत्र पर छपे हैं। हर परीक्षा फ़ॉर्म यहीं से भरा जाता है।",
    "Personal": "व्यक्तिगत",
    "Contact and address": "संपर्क और पता",
    "Education": "शिक्षा",
    "Exam preferences": "परीक्षा से जुड़ी पसंद",
    "Photo ID": "फ़ोटो पहचान पत्र",
    "Full name (exactly as on Class 10 marksheet)": "पूरा नाम (ठीक वैसा जैसा कक्षा 10 की मार्कशीट पर है)",
    "Father's name": "पिता का नाम",
    "Mother's name": "माता का नाम",
    "Date of birth": "जन्म तिथि",
    "Gender": "लिंग",
    "Category": "वर्ग (कैटेगरी)",
    "Person with disability (PwD)": "दिव्यांग (PwD)",
    "Nationality": "राष्ट्रीयता",
    "Email": "ईमेल",
    "Mobile number": "मोबाइल नंबर",
    "Address line 1": "पता, पंक्ति 1",
    "Address line 2": "पता, पंक्ति 2",
    "City / town": "शहर / कस्बा",
    "District": "ज़िला",
    "State": "राज्य",
    "PIN code": "पिन कोड",
    "Class 10 board": "कक्षा 10 बोर्ड",
    "Class 10 passing year": "कक्षा 10 पास करने का वर्ष",
    "Class 10 percentage / CGPA": "कक्षा 10 प्रतिशत / CGPA",
    "Class 10 roll number": "कक्षा 10 रोल नंबर",
    "Class 12 board": "कक्षा 12 बोर्ड",
    "Class 12 passing year": "कक्षा 12 पास करने का वर्ष",
    "Class 12 percentage": "कक्षा 12 प्रतिशत",
    "Class 12 roll number": "कक्षा 12 रोल नंबर",
    "Class 12 status": "कक्षा 12 की स्थिति",
    "Graduation degree": "स्नातक डिग्री",
    "Graduation percentage": "स्नातक प्रतिशत",
    "Graduation university": "स्नातक विश्वविद्यालय",
    "Graduation year": "स्नातक वर्ष",
    "Exam city, choice 1": "परीक्षा शहर, पहली पसंद",
    "Exam city, choice 2": "परीक्षा शहर, दूसरी पसंद",
    "Question paper language": "प्रश्न पत्र की भाषा",
    "Photo ID type": "फ़ोटो पहचान पत्र का प्रकार",
    "Photo ID, last 4 digits only": "फ़ोटो पहचान पत्र, केवल अंतिम 4 अंक",
    "APAAR / ABC ID (if you have one)": "APAAR / ABC ID (अगर है)",
    "We never store the full number or an image of the ID.": "हम पूरा नंबर या पहचान पत्र की फ़ोटो कभी सेव नहीं करते।",
    "Save profile": "प्रोफ़ाइल सेव करें",
    // documents
    "Photo, signature, marksheet": "फ़ोटो, हस्ताक्षर, मार्कशीट",
    "Photo": "फ़ोटो",
    "Passport photo": "पासपोर्ट फ़ोटो",
    "Signature": "हस्ताक्षर",
    "Marksheet": "मार्कशीट",
    "Saving documents is off.": "दस्तावेज़ सेव करना बंद है।",
    "Turn it on": "चालू करें",
    "Save your photo, signature and marksheet in your SAARTHI account? You can delete them any time.": "अपनी फ़ोटो, हस्ताक्षर और मार्कशीट अपने सारथी खाते में सेव करें? आप इन्हें कभी भी हटा सकते हैं।",
    "File is over 5 MB.": "फ़ाइल 5 MB से बड़ी है।",
    "Loading preview": "प्रीव्यू लोड हो रहा है",
    "Preview unavailable": "प्रीव्यू उपलब्ध नहीं",
    "Delete your saved ": "अपना सेव किया हुआ हटाएँ: ",
    "? This cannot be undone.": "? इसे वापस नहीं लाया जा सकता।",
    // exams on profile
    "Exams": "परीक्षाएँ",
    "Forms ready to fill": "भरने के लिए तैयार फ़ॉर्म",
    "Open an exam to see your form pre-filled and checked.": "कोई परीक्षा खोलें और अपना पहले से भरा, जाँचा हुआ फ़ॉर्म देखें।",
    "Track this": "ट्रैक करें",
    // extension
    "Autofill on the official site": "आधिकारिक साइट पर अपने-आप भरना",
    "The SAARTHI Autofill extension for Chrome fills the official form from this profile. You log in, solve the captcha and submit yourself.": "Chrome के लिए सारथी ऑटोफ़िल एक्सटेंशन इसी प्रोफ़ाइल से आधिकारिक फ़ॉर्म भरता है। लॉग इन, कैप्चा और सबमिट आप खुद करते हैं।",
    "Install the extension (Chrome, 1 minute)": "एक्सटेंशन इंस्टॉल करें (Chrome, 1 मिनट)",
    "Download the extension": "एक्सटेंशन डाउनलोड करें",
    "and unzip it.": "और उसे अनज़िप करें।",
    "and turn on Developer mode.": "और Developer mode चालू करें।",
    "Click Load unpacked and pick the": "Load unpacked पर क्लिक करें और यह चुनें:",
    "folder.": "फ़ोल्डर।",
    "Connect extension": "एक्सटेंशन जोड़ें",
    "Disconnect all": "सभी हटाएँ",
    "Extension connected. Open an exam form and click the SAARTHI icon.": "एक्सटेंशन जुड़ गया। कोई परीक्षा फ़ॉर्म खोलें और सारथी आइकन पर क्लिक करें।",
    "Install the SAARTHI Autofill extension in Chrome first, then reload this page.": "पहले Chrome में सारथी ऑटोफ़िल एक्सटेंशन इंस्टॉल करें, फिर यह पेज दोबारा लोड करें।",
    "The extension did not answer. Reload this page and try again.": "एक्सटेंशन ने जवाब नहीं दिया। पेज दोबारा लोड करके फिर कोशिश करें।",
    "Reload this page and click Connect extension.": "पेज दोबारा लोड करें और 'एक्सटेंशन जोड़ें' पर क्लिक करें।",
    "Try it on the sample form": "सैंपल फ़ॉर्म पर आज़माएँ",
    // institutes on profile
    "Your institutes": "आपके संस्थान",
    "Join batch": "बैच से जुड़ें",
    "Join": "जुड़ें",
    "with code": "कोड से",
    "Leave this batch? The institute will stop seeing your readiness.": "यह बैच छोड़ें? संस्थान आपकी तैयारी देखना बंद कर देगा।",
    // data rights
    "Your data": "आपका डेटा",
    "Download my data": "मेरा डेटा डाउनलोड करें",
    "Delete my account": "मेरा खाता हटाएँ",
    "Delete removes your profile, saved documents and login permanently.": "हटाने पर आपकी प्रोफ़ाइल, सेव किए दस्तावेज़ और लॉगिन हमेशा के लिए मिट जाते हैं।",
    "Delete your SAARTHI account? Your profile, saved documents and login are removed permanently.": "अपना सारथी खाता हटाएँ? आपकी प्रोफ़ाइल, सेव किए दस्तावेज़ और लॉगिन हमेशा के लिए मिट जाएँगे।",
    "Your account and data have been deleted.": "आपका खाता और डेटा हटा दिया गया है।",
    "Delete failed: ": "हटाना नहीं हो सका: ",
    // form page
    "Your form, pre-filled": "आपका फ़ॉर्म, पहले से भरा हुआ",
    "Your form, pre-filled | SAARTHI": "आपका फ़ॉर्म, पहले से भरा हुआ | सारथी",
    "You look eligible": "आप पात्र लगते हैं",
    "You may not be eligible": "आप शायद पात्र नहीं हैं",
    "Check these points": "ये बातें जाँचें",
    "Fill it on the official site": "आधिकारिक साइट पर भरें",
    "With the SAARTHI Autofill extension, open the official form, log in and solve the captcha yourself, then click": "सारथी ऑटोफ़िल एक्सटेंशन के साथ आधिकारिक फ़ॉर्म खोलें, लॉग इन और कैप्चा खुद करें, फिर क्लिक करें",
    "Fill this page": "यह पेज भरें",
    ". SAARTHI fills what it can and highlights every field. It never submits or pays. Review each field before you submit.": "। सारथी जितना हो सके भरता है और हर फ़ील्ड को हाइलाइट करता है। यह कभी सबमिट या भुगतान नहीं करता। सबमिट करने से पहले हर फ़ील्ड जाँचें।",
    "On a phone, use the copy buttons above.": "फ़ोन पर ऊपर दिए कॉपी बटन इस्तेमाल करें।",
    "Open official site": "आधिकारिक साइट खोलें",
    "Print fill sheet": "भरने की शीट प्रिंट करें",
    "Fill sheet printed from SAARTHI on ": "सारथी से प्रिंट की गई शीट, तारीख: ",
    ". Type these values on the official site. Check each against your certificates.": "। ये जानकारी आधिकारिक साइट पर लिखें। हर एक को अपने प्रमाणपत्रों से मिलाएँ।",
    "Uploads this form asks for": "यह फ़ॉर्म ये अपलोड माँगता है",
    "Saved in your profile": "आपकी प्रोफ़ाइल में सेव है",
    "Keep a scan ready to upload on the site": "साइट पर अपलोड के लिए स्कैन तैयार रखें",
    "Taken live on the site, nothing to upload": "साइट पर लाइव ली जाती है, कुछ अपलोड नहीं करना",
    "Not needed for your profile": "आपकी प्रोफ़ाइल के लिए ज़रूरी नहीं",
    "Seen on page image": "पेज की इमेज में देखा गया",
    "Spelling must match your Class 10 certificate letter for letter.": "स्पेलिंग आपके कक्षा 10 प्रमाणपत्र से अक्षरशः मिलनी चाहिए।",
    "to fill upload fields in one tap.": "ताकि अपलोड वाले फ़ील्ड एक टैप में भरें।",
    // institute page
    "SAARTHI for institutes": "संस्थानों के लिए सारथी",
    "See which students are ready before the deadline": "देखें कि अंतिम तिथि से पहले कौन-से छात्र तैयार हैं",
    "Create a batch, share the join code in class, and see each student's profile, photo and signature status and the next form deadline. You never see marks, ID numbers or document images.": "बैच बनाएँ, कक्षा में जॉइन कोड बाँटें, और हर छात्र की प्रोफ़ाइल, फ़ोटो और हस्ताक्षर की स्थिति और अगली फ़ॉर्म तिथि देखें। आप अंक, पहचान नंबर या दस्तावेज़ों की फ़ोटो कभी नहीं देखते।",
    "Institute name": "संस्थान का नाम",
    "Batch name": "बैच का नाम",
    "Batch, e.g. JEE 2027 Morning": "बैच, जैसे JEE 2027 सुबह",
    "Create batch": "बैच बनाएँ",
    "Your batches": "आपके बैच",
    "All batches": "सभी बैच",
    "Students join at": "छात्र यहाँ जुड़ते हैं:",
    "Students agree to share this when they join and can leave the batch from their profile at any time.": "छात्र जुड़ते समय यह साझा करने की सहमति देते हैं और अपनी प्रोफ़ाइल से कभी भी बैच छोड़ सकते हैं।",
    "No students yet. Share the code in class; students who join appear here.": "अभी कोई छात्र नहीं। कक्षा में कोड बाँटें; जुड़ने वाले छात्र यहाँ दिखेंगे।",
    "Student": "छात्र",
    "Next deadline": "अगली अंतिम तिथि",
    "Download CSV": "CSV डाउनलोड करें",
    // privacy page
    "SAARTHI privacy notice and terms": "सारथी गोपनीयता सूचना और शर्तें",
    "Privacy notice and terms": "गोपनीयता सूचना और शर्तें",
    "Version 2026-11-23. Written for the Digital Personal Data Protection Act, 2023.": "संस्करण 2026-11-23। डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 के अनुसार लिखा गया।",
    "What SAARTHI is": "सारथी क्या है",
    "SAARTHI reads official exam and job notifications and helps you check and fill your application. It is not an official service of NTA, ICAI, UPSC, SSC or any exam body. Always confirm on the official site before you submit or pay.": "सारथी आधिकारिक परीक्षा और नौकरी अधिसूचनाएँ पढ़ता है और आपके आवेदन को जाँचने और भरने में मदद करता है। यह NTA, ICAI, UPSC, SSC या किसी परीक्षा संस्था की आधिकारिक सेवा नहीं है। सबमिट या भुगतान से पहले हमेशा आधिकारिक साइट पर पुष्टि करें।",
    "What we collect, and why": "हम क्या लेते हैं, और क्यों",
    "Without signing in:": "बिना साइन इन किए:",
    "the question you ask and the document you check are sent to the AI model to answer you. Photos and signatures you check are not saved. We keep counts and cost logs with no name attached.": "आपका सवाल और जाँचा गया दस्तावेज़ जवाब देने के लिए AI मॉडल को भेजा जाता है। जाँची गई फ़ोटो और हस्ताक्षर सेव नहीं होते। हम बिना नाम के केवल गिनती और खर्च का रिकॉर्ड रखते हैं।",
    "When you sign in:": "साइन इन करने पर:",
    "your email, the profile you type (name, date of birth, category, address, school and college details), the exams you track, and your consent choices.": "आपका ईमेल, आपकी भरी प्रोफ़ाइल (नाम, जन्म तिथि, वर्ग, पता, स्कूल और कॉलेज की जानकारी), आपकी ट्रैक की गई परीक्षाएँ, और आपकी सहमति के विकल्प।",
    "Only if you turn it on:": "केवल आपके चालू करने पर:",
    "your photo, signature and marksheet, so forms can be filled in one tap. They are kept in a private store that only your signed-in account can open.": "आपकी फ़ोटो, हस्ताक्षर और मार्कशीट, ताकि फ़ॉर्म एक टैप में भरें। ये एक निजी स्टोर में रखे जाते हैं जिसे केवल आपका साइन-इन खाता खोल सकता है।",
    "your Aadhaar number or Aadhaar image, your passwords, OTPs or payment details. For a photo ID we keep only the last 4 digits.": "आपका आधार नंबर या आधार की फ़ोटो, आपके पासवर्ड, OTP या भुगतान की जानकारी। फ़ोटो पहचान पत्र के केवल अंतिम 4 अंक रखे जाते हैं।",
    "We use this data only to check and pre-fill your exam forms and to show your deadlines. We do not sell it, show ads, or share it with anyone except as listed below.": "हम इस डेटा का उपयोग केवल आपके परीक्षा फ़ॉर्म जाँचने, पहले से भरने और अंतिम तिथियाँ दिखाने के लिए करते हैं। हम इसे बेचते नहीं, विज्ञापन नहीं दिखाते, और नीचे बताए लोगों के अलावा किसी से साझा नहीं करते।",
    "Who else sees it": "और कौन देखता है",
    "Your institute, only if you join its batch:": "आपका संस्थान, केवल अगर आप उसके बैच से जुड़ते हैं:",
    "your name, email, how complete your profile is, whether your documents are saved, and your next deadline. Never your marks, ID digits or document images. You can leave a batch at any time.": "आपका नाम, ईमेल, प्रोफ़ाइल कितनी पूरी है, दस्तावेज़ सेव हैं या नहीं, और आपकी अगली अंतिम तिथि। आपके अंक, पहचान के अंक या दस्तावेज़ों की फ़ोटो कभी नहीं। आप कभी भी बैच छोड़ सकते हैं।",
    "stores the data (Firestore and Cloud Storage in Mumbai, asia-south1) and runs the Gemini models that read notifications and answer questions.": "डेटा रखता है (मुंबई, asia-south1 में Firestore और Cloud Storage) और Gemini मॉडल चलाता है जो अधिसूचनाएँ पढ़ते हैं और सवालों के जवाब देते हैं।",
    "Your rights": "आपके अधिकार",
    "See and download": "देखें और डाउनलोड करें",
    "everything we hold about you: My profile, then \"Download my data\".": "आपके बारे में हमारे पास जो कुछ है: मेरी प्रोफ़ाइल, फिर \"मेरा डेटा डाउनलोड करें\"।",
    "Correct": "सुधारें",
    "any detail by editing your profile.": "कोई भी जानकारी, प्रोफ़ाइल बदलकर।",
    "everything: My profile, then \"Delete my data\". This removes your profile, saved documents, batch memberships, activity records and your sign-in.": "सब कुछ: मेरी प्रोफ़ाइल, फिर \"मेरा डेटा हटाएँ\"। इससे आपकी प्रोफ़ाइल, सेव किए दस्तावेज़, बैच सदस्यता, गतिविधि रिकॉर्ड और आपका साइन-इन मिट जाता है।",
    "Withdraw consent": "सहमति वापस लें",
    "for saved documents at any time; they are deleted when you do.": "सेव किए दस्तावेज़ों के लिए कभी भी; ऐसा करते ही वे हट जाते हैं।",
    "Under 18": "18 साल से कम",
    "If you are under 18, a parent or guardian must agree before you save a profile. SAARTHI asks for their email and their agreement, and refuses to save a date of birth under 18 without it.": "अगर आपकी उम्र 18 साल से कम है, तो प्रोफ़ाइल सेव करने से पहले माता-पिता या अभिभावक की सहमति ज़रूरी है। सारथी उनका ईमेल और सहमति माँगता है, और इसके बिना 18 से कम की जन्म तिथि सेव नहीं करता।",
    "The browser extension": "ब्राउज़र एक्सटेंशन",
    "SAARTHI Autofill fills fields on the official site only when you click \"Fill this page\". It never fills passwords, OTPs, captchas, payment fields or declaration boxes, and it never clicks submit or pay. You review every field and submit the form yourself.": "सारथी ऑटोफ़िल आधिकारिक साइट पर फ़ील्ड तभी भरता है जब आप \"यह पेज भरें\" पर क्लिक करते हैं। यह पासवर्ड, OTP, कैप्चा, भुगतान फ़ील्ड या घोषणा वाले बॉक्स कभी नहीं भरता, और सबमिट या भुगतान पर कभी क्लिक नहीं करता। हर फ़ील्ड आप जाँचते हैं और फ़ॉर्म खुद सबमिट करते हैं।",
    "Terms of use": "उपयोग की शर्तें",
    "SAARTHI shows each rule with the page of the official notification it came from. The notification is the authority; if they differ, follow the notification.": "सारथी हर नियम के साथ आधिकारिक अधिसूचना का वह पेज दिखाता है जहाँ से वह लिया गया। अधिसूचना ही अंतिम है; अगर अंतर हो, तो अधिसूचना मानें।",
    "You are responsible for what you submit on the official site.": "आधिकारिक साइट पर आप जो सबमिट करते हैं, उसकी ज़िम्मेदारी आपकी है।",
    "Do not use SAARTHI to fill forms for someone else without their permission.": "किसी और की अनुमति के बिना उसका फ़ॉर्म भरने के लिए सारथी का उपयोग न करें।",
    "Contact and grievances": "संपर्क और शिकायतें",
    "Eligibility, fee and deadline": "पात्रता, फ़ीस और अंतिम तिथि",
    "Checking your profile against the official rules…": "आपकी प्रोफ़ाइल को आधिकारिक नियमों से मिलाया जा रहा है…",
    "Fill on the site": "साइट पर भरें",
    "Missing in your profile": "आपकी प्रोफ़ाइल में नहीं है",
    "Add it": "जोड़ें",
    "Copy": "कॉपी करें",
    "Source (check)": "स्रोत (जाँचें)",
    "Fee:": "फ़ीस:",
    "Check the fee table on the official site.": "आधिकारिक साइट पर फ़ीस तालिका देखें।",
    "Closes today": "आज बंद होगा",
    "No open application, late-fee or correction window left in this notification.": "इस अधिसूचना में आवेदन, लेट फ़ीस या सुधार की कोई खुली अवधि नहीं बची है।",
    "Based on your profile and the rules quoted from the official notification. Confirm on the official site.": "आपकी प्रोफ़ाइल और आधिकारिक अधिसूचना से लिए गए नियमों पर आधारित। आधिकारिक साइट पर पुष्टि करें।",
    "Sign in": "साइन इन करें",
    "to fill these from your profile. Below is the field list from the official documents.": "ताकि ये आपकी प्रोफ़ाइल से भर जाएँ। नीचे आधिकारिक दस्तावेज़ों से फ़ील्ड की सूची है।",
    "Not saved.": "सेव नहीं है।",
    "No exam selected.": "कोई परीक्षा नहीं चुनी गई।",
    "Pick one": "एक चुनें",
    "10 digits, no +91": "10 अंक, +91 के बिना",
  };

  // Text built at run time (counts, dates, exam names): regex -> Hindi.
  const PAT = [
    [/^(.+): your form, pre-filled$/, (m) => m[1] + ": आपका फ़ॉर्म, पहले से भरा हुआ"],
    [/^(.+) form, pre-filled \| SAARTHI$/, (m) => m[1] + " फ़ॉर्म, पहले से भरा हुआ | सारथी"],
    [/^(\d+) filled$/, (m) => m[1] + " भरे गए"],
    [/^(\d+) missing$/, (m) => m[1] + " बाकी"],
    [/^(\d+) to fix$/, (m) => m[1] + " ठीक करने हैं"],
    [/^(\d+) days? left$/, (m) => m[1] + " दिन बाकी"],
    [/^Your fee: (.+)$/, (m) => "आपकी फ़ीस: " + m[1]],
    [/^With late fee, apply by (.+)$/, (m) => "लेट फ़ीस के साथ, आवेदन की अंतिम तिथि " + m[1]],
    [/^Corrections close (.+)$/, (m) => "सुधार की अंतिम तिथि " + m[1]],
    [/^Apply by (.+)$/, (m) => "आवेदन की अंतिम तिथि " + m[1]],
    [/^(Source|Seen on page image|Source \(check\)): p\.(\d+)$/, (m) => ({ "Source": "स्रोत", "Seen on page image": "पेज की इमेज में देखा", "Source (check)": "स्रोत (जाँचें)" })[m[1]] + ": पेज " + m[2]],
    [/^Fields come from your profile\. Field list read from the official documents: (\d+) quoted from text, (\d+) read from scanned page images \(open the page to check\)\.$/,
      (m) => `फ़ील्ड आपकी प्रोफ़ाइल से भरे गए हैं। फ़ील्ड सूची आधिकारिक दस्तावेज़ों से: ${m[1]} टेक्स्ट से उद्धृत, ${m[2]} स्कैन किए पेज की इमेज से पढ़े गए (जाँचने के लिए पेज खोलें)।`],
    [/^Fill sheet printed from SAARTHI on (.+?)\. Type these values on the official site\. Check each against your certificates\.$/,
      (m) => `सारथी से ${m[1]} को प्रिंट की गई फ़िल शीट। ये जानकारी आधिकारिक साइट पर टाइप करें। हर एक को अपने प्रमाणपत्रों से मिलाएँ।`],
  ];
  const lookup = (key) => {
    if (HI[key]) return HI[key];
    for (const [re, fn] of PAT) { const m = key.match(re); if (m) return fn(m); }
    return null;
  };

  const lang = () => { try { return localStorage.getItem("saarthi_lang") || "en"; } catch (e) { return "en"; } };
  const orig = new WeakMap();  // node -> original English, so switching back is exact
  const ATTRS = ["placeholder", "title", "aria-label"];

  function trNode(n, hi) {
    if (!orig.has(n)) orig.set(n, n.nodeValue);
    const en = orig.get(n);
    const key = en.trim();
    if (!key) return;
    const t = hi ? lookup(key) : null;
    const want = t ? en.replace(key, t) : en;
    if (n.nodeValue !== want) n.nodeValue = want;
  }

  function trEl(el, hi) {
    ATTRS.forEach((a) => {
      if (!el.hasAttribute || !el.hasAttribute(a)) return;
      const k = "i18nOrig" + a.replace(/-/g, "");
      if (!(k in el.dataset)) el.dataset[k] = el.getAttribute(a);
      const en = el.dataset[k];
      const want = hi && HI[en.trim()] ? HI[en.trim()] : en;
      if (el.getAttribute(a) !== want) el.setAttribute(a, want);
    });
  }

  function apply(root) {
    const hi = lang() === "hi";
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement && /^(SCRIPT|STYLE|INPUT|TEXTAREA)$/.test(n.parentElement.tagName)) || (n.parentElement && n.parentElement.closest("[data-no-i18n]")) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    let n;
    while ((n = w.nextNode())) trNode(n, hi);
    if (root.querySelectorAll) { trEl(root, hi); root.querySelectorAll("[placeholder],[title],[aria-label]").forEach((el) => trEl(el, hi)); }
  }

  function applyTitle() {
    // A page script may set a new English title after load; take it as the new original.
    if (document.title !== document.__i18nSet) document.__i18nTitle = document.title;
    const want = (lang() === "hi" && lookup(document.__i18nTitle)) || document.__i18nTitle;
    document.__i18nSet = want;
    if (document.title !== want) document.title = want;
  }

  function applyAll() {
    const hi = lang() === "hi";
    document.documentElement.lang = hi ? "hi" : "en";
    if (!document.body) return;
    apply(document.body);
    applyTitle();
    const b = document.getElementById("saarthi-lang-toggle");
    if (b) b.textContent = hi ? "English" : "हिंदी";
  }

  // Dialogs built from strings in the page scripts.
  const tr = (s) => {
    if (lang() !== "hi" || typeof s !== "string") return s;
    if (HI[s.trim()]) return HI[s.trim()];
    for (const k of Object.keys(HI)) if (k.length > 12 && s.startsWith(k)) return HI[k] + s.slice(k.length);
    return s;
  };
  const _confirm = window.confirm.bind(window), _alert = window.alert.bind(window);
  window.confirm = (m) => _confirm(tr(m));
  window.alert = (m) => _alert(tr(m));

  function addToggle() {
    const nav = document.querySelector(".acct-nav") || document.querySelector("header nav");
    if (!nav || document.getElementById("saarthi-lang-toggle")) return;
    const b = document.createElement("a");
    b.href = "#";
    b.id = "saarthi-lang-toggle";
    b.setAttribute("data-no-i18n", "");
    b.setAttribute("lang", "hi");
    b.addEventListener("click", (e) => {
      e.preventDefault();
      try { localStorage.setItem("saarthi_lang", lang() === "hi" ? "en" : "hi"); } catch (err) {}
      applyAll();
      window.dispatchEvent(new Event("saarthi-lang"));  // pages with server-written text refetch it
    });
    nav.appendChild(b);
  }

  function start() {
    addToggle();
    applyAll();
    new MutationObserver((muts) => {
      if (lang() !== "hi") return;
      muts.forEach((m) => {
        if (m.type === "characterData") { if (!orig.has(m.target) || lookup(m.target.nodeValue.trim())) { orig.delete(m.target); trNode(m.target, true); } return; }
        m.addedNodes.forEach((n) => { if (n.nodeType === 3) { orig.delete(n); trNode(n, true); } else if (n.nodeType === 1) apply(n); });
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    const t = document.querySelector("title");
    if (t) new MutationObserver(applyTitle).observe(t, { childList: true, characterData: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
