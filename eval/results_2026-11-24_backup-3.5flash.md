# SAARTHI Evaluation Report — Deployed Service
**Date:** 2026-11-20  
**Target URL:** `http://localhost:8077/api/ask`  
**Serving Revision:** Cloud Run `asia-south1` (Model: Gemini 3.8 Flash, low-thinking fast path; Judge: Gemini 3.1 Pro Preview)  

## 1. Summary Metrics Table

| Metric | NTA JEE Main 2027 | ICAI CA Foundation Jan 2027 | Combined / Total |
|---|---|---|---|
| **Questions Evaluated** | 15 | 38 | 53 |
| **Answer Accuracy (Correct Verdict)** | **13/15 (86.7%)** | **34/38 (89.5%)** | **47/53 (88.7%)** |
| **Citation Accuracy (Document + Page $\pm 1$)** | 15/15 (100.0%) | 29/38 (76.3%) | 44/53 (83.0%) |
| **Page-Verified Quote Share** | 11/15 (73.3%) | 29/38 (76.3%) | 40/53 (75.5%) |
| **Out-of-Scope Refusals** | 2/2 (100.0%) | 3/3 (100.0%) | 5/5 (100.0%) |
| **Median Latency** | 10.83 s | 10.21 s | 10.41 s |
| **P90 Latency** | 23.15 s | 19.89 s | 19.89 s |
| **Cost per Answer (₹)** | ₹1.624 | ₹0.645 | ₹0.922 |

## 3. Detailed Question Analysis & Failure Breakdown

### nta_jeemain_2027_testset.json Detailed Review

- **Passed:** 13/15
- **Failed / Needs Review:** 2/15

#### Questions with Verdict or Citation Mismatches:

##### [J07] OBC-NCL male, applying for both Paper 1 and Paper 2A (B.Arch), centre in India. How much is the fee?
- **Type:** `fee`
- **Expected Verdict & Fact:** Rs 2,000 per session (General/Gen-EWS/OBC-NCL male, two papers, centre in India).
- **Expected Source & Page:** BUL (Page 7, alt: [6])
- **Actual Verdict:** `ANSWER: Rs. 2,500 (Rs. 2,000 application fee + Rs. 500 late fee)`
- **Actual Explanation:** The base fee for an OBC (NCL) Male candidate applying for both Paper 1 and Paper 2A at a centre in India is Rs. 2,000. Since today is 24 November 2026, which falls within the late fee submission window (23 November to 26 November 2026), an additional late fee of Rs. 500 is applicable. Therefore, the total fee to be paid is Rs. 2,500.
- **Actual Citation:** File `NTA_JEEMain2027_InformationBulletin.pdf`, Page `7`, Quote: "General/ Gen-EWS/ OBC (NCL) Male 2,000" (verified=False)
- **Judge Verdict:** Correct=`False`, Cited=`True`
- **Judge Reason:** The assistant incorrectly adds a late fee of Rs. 500 based on an assumed date, changing the total fee to Rs. 2,500, whereas the ground truth states the fee is Rs 2,000. The citation provided matches the ground truth.

##### [J09] My signature scan is 120 KB JPG. Will it be accepted?
- **Type:** `document`
- **Expected Verdict & Fact:** No. The signature must be JPG/JPEG between 10 kB and 100 kB.
- **Expected Source & Page:** BUL (Page 9, alt: [8])
- **Actual Verdict:** `ELIGIBLE IF the signature file size is reduced to be between 10 kB and 100 kB.`
- **Actual Explanation:** Your current signature scan of 120 KB will not be accepted as it exceeds the maximum limit. To be eligible, you must compress the JPG/JPEG file so that its size is between 10 kB and 100 kB. You can upload this corrected file during the ongoing late fee application window, which is open until 26 November 2026 (Up to 11:50 P.M.).
- **Actual Citation:** File `NTA_JEEMain2027_InformationBulletin.pdf`, Page `9`, Quote: "Signature file should be JPG/JPEG format (clearly legible) between 10 kB to 100 kB." (verified=True)
- **Judge Verdict:** Correct=`False`, Cited=`True`
- **Judge Reason:** The assistant correctly answers the question regarding the signature file size limit. However, it includes additional key facts (a late fee application window and a specific deadline of 26 November 2026) that are not present in the ground truth, violating the requirement that every key fact must match the ground truth. The citation is correct.

### icai_foundation_jan2027_testset.json Detailed Review

- **Passed:** 27/38
- **Failed / Needs Review:** 11/38

#### Questions with Verdict or Citation Mismatches:

##### [D01] Today is 21 November 2026. Can I still fill the CA Foundation January 2027 exam form?
- **Type:** `deadline`
- **Expected Verdict & Fact:** No. The last date with late fee was 19 November 2026, 23:59 IST and there is no provision after that. Only the correction window (20-22 Nov) is open, for centre/medium changes by those who already applied.
- **Expected Source & Page:** GN (Page 2, alt: [])
- **Actual Verdict:** `NOT ELIGIBLE`
- **Actual Explanation:** The last date for online submission of the exam form with a late fee was 19-November-2026, which has already passed. Therefore, you can no longer fill out the application form for the January 2027 session.
- **Actual Citation:** File `ICAI_Important_Dates_Jan2027.pdf`, Page `1`, Quote: "Last Date for Online Submission of form with late fee 19-November-2026 (23:59 Hrs IST)" (verified=True)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly states that the user is not eligible because the deadline with late fee was 19 November 2026. However, it cites the wrong document name ('ICAI_Important_Dates_Jan2027.pdf' instead of 'ICAI_Foundation_Guidance_Jan2027.pdf').

##### [E02] I registered for CA Foundation on 10 September 2026. Can I appear in January 2027?
- **Type:** `eligibility`
- **Expected Verdict & Fact:** No. The registration cut-off for January 2027 was 1 September 2026. A 10 September registration misses it; the next session (May 2027) is the realistic target, subject to its own notification.
- **Expected Source & Page:** GN (Page 4, alt: [1, 4])
- **Actual Verdict:** `NOT ELIGIBLE`
- **Actual Explanation:** आप जनवरी 2027 की परीक्षा के लिए पात्र नहीं हैं क्योंकि आपने 10 सितंबर 2026 को पंजीकरण कराया था। नियम के अनुसार, जनवरी 2027 परीक्षा में बैठने के लिए उम्मीदवार का फाउंडेशन कोर्स में पंजीकरण 1 सितंबर 2026 या उससे पहले होना अनिवार्य है।
- **Actual Citation:** File `ICAI_Fnd_Int_Requirements_Jan2027.pdf`, Page `2`, Quote: "Candidate should be registered in Foundation Course on or before 1st September 2026." (verified=True)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly states that the user is not eligible because the registration deadline was 1 September 2026. However, it cites the wrong document name ('ICAI_Fnd_Int_Requirements_Jan2027.pdf' instead of 'ICAI_Foundation_Guidance_Jan2027.pdf').

##### [E03] I registered exactly on 1 September 2026. Am I eligible for January 2027?
- **Type:** `eligibility`
- **Expected Verdict & Fact:** Yes. 'On or before 1st September 2026' includes 1 September.
- **Expected Source & Page:** GN (Page 4, alt: [1, 4])
- **Actual Verdict:** `ELIGIBLE IF YOU HAVE ALREADY SUBMITTED THE EXAM FORM BY 19-NOVEMBER-2026`
- **Actual Explanation:** आपकी रजिस्ट्रेशन तिथि के अनुसार आप योग्य हैं क्योंकि आपने ठीक 1 सितंबर 2026 को पंजीकरण कराया था। हालांकि, ध्यान दें कि जनवरी 2027 परीक्षा के लिए ऑनलाइन आवेदन फॉर्म जमा करने की अंतिम तिथि (विलंब शुल्क के साथ) 19 नवंबर 2026 थी, जो कि बीत चुकी है। यदि आपने पहले ही फॉर्म भर दिया है, तो आपको 1 दिसंबर 2026 तक SSP पोर्टल पर अपनी कक्षा 12वीं की मार्कशीट या एडमिट कार्ड भी अपलोड करना होगा।
- **Actual Citation:** File `ICAI_Fnd_Int_Requirements_Jan2027.pdf`, Page `2`, Quote: "Candidate should be registered in Foundation Course on or before 1st September 2026." (verified=True)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly confirms eligibility based on the registration date. However, it cites an incorrect document name ('ICAI_Fnd_Int_Requirements_Jan2027.pdf' instead of 'ICAI_Foundation_Guidance_Jan2027.pdf').

##### [E04] I passed Class 12 in 2025 and registered for Foundation in July 2026. What document must be on SSP?
- **Type:** `eligibility`
- **Expected Verdict & Fact:** Eligible. The Class 12 board mark sheet must be uploaded on SSP.
- **Expected Source & Page:** GN (Page 1, alt: [])
- **Actual Verdict:** `ANSWER: 12th Class Board Mark Sheet`
- **Actual Explanation:** चूंकि आपने 2025 में कक्षा 12वीं पास कर ली है, इसलिए आपको SSP पोर्टल पर अपनी कक्षा 12वीं की बोर्ड मार्कशीट (12th Class Board Mark Sheet) अपलोड करनी होगी। यह दस्तावेज आपके फाउंडेशन परीक्षा के लिए आवश्यक है।
- **Actual Citation:** File `ICAI_Fnd_Int_Requirements_Jan2027.pdf`, Page `2`, Quote: "Passed 12th Standard from a recognized Board and his/her 12th Class Mark sheet must be uploaded in SSP" (verified=False)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly states that the 12th Class Board Mark Sheet must be uploaded on the SSP portal. However, it cites the wrong document ('ICAI_Fnd_Int_Requirements_Jan2027.pdf' instead of 'ICAI_Foundation_Guidance_Jan2027.pdf').

##### [E05] I am an old CPT student. Can I write Foundation January 2027?
- **Type:** `eligibility`
- **Expected Verdict & Fact:** Yes, if you have converted from CPT to Foundation as on the date of filling the exam form (and meet the Class 12 condition).
- **Expected Source & Page:** GN (Page 4, alt: [1, 4])
- **Actual Verdict:** `NOT ELIGIBLE`
- **Actual Explanation:** The deadline to submit the online application form for the January 2027 session was 19-November-2026 (with late fee), which has already passed. Additionally, old students whose course code is not NEWFND23 or CONFND23 must convert to the new course on the SSP portal before applying.
- **Actual Citation:** File `ICAI_Important_Dates_Jan2027.pdf`, Page `1`, Quote: "Last Date for Online Submission of form with late fee 19-November-2026 (23:59 Hrs IST)" (verified=True)
- **Judge Verdict:** Correct=`False`, Cited=`False`
- **Judge Reason:** The assistant incorrectly states the student is not eligible due to a passed deadline, contradicting the ground truth which states they are eligible if converted. The assistant also cites the wrong document.

##### [E06] My SSP dashboard shows course code FND (old). What do I do before applying?
- **Type:** `eligibility`
- **Expected Verdict & Fact:** Convert to the new course (NEWFND23 or CONFND23) on SSP: Student Functions > Student Module > Course Registration > Apply for Conversion. No fee is required.
- **Expected Source & Page:** REQ (Page 1, alt: [])
- **Actual Verdict:** `ANSWER: Convert to the new course on SSP before applying.`
- **Actual Explanation:** चूंकि आपका कोर्स कोड NEWFND23 या CONFND23 नहीं है, इसलिए आपको जनवरी 2027 परीक्षा के लिए आवेदन करने से पहले SSP पोर्टल पर नए कोर्स में कनवर्ट करना होगा।
- **Actual Citation:** File `ICAI_Fnd_Int_Requirements_Jan2027.pdf`, Page `1`, Quote: "Candidate whose course code in their dashboard is not as under need to convert to new course before making application for January 2027." (verified=True)
- **Judge Verdict:** Correct=`False`, Cited=`True`
- **Judge Reason:** The assistant correctly states that the user must convert to the new course on SSP. However, it omits key facts from the ground truth, specifically the navigation path to perform the conversion and the detail that no fee is required.

##### [E10] I failed Accounting last attempt but cleared the other three papers. Can I get exemption in those three?
- **Type:** `eligibility`
- **Expected Verdict & Fact:** No. There is no concept of paper-wise exemption in the Foundation exam; all four papers must be taken again.
- **Expected Source & Page:** GN (Page 2, alt: [])
- **Actual Verdict:** `NO`
- **Actual Explanation:** To pass the Foundation Examination, you must secure a minimum of 40 marks in each paper and a minimum of 50% marks in the aggregate of all four papers in one sitting. There is no provision in the rules for paper-wise exemptions or carrying forward passing marks from a previous attempt.
- **Actual Citation:** File `ICAI_Foundation_Guidance_Jan2027.pdf`, Page `9`, Quote: "A Candidate will be declared to have passed the Foundation Examination if he secures a minimum of 40 marks in each paper and a minimum of 50% marks in aggregate" (verified=True)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly answers that there are no paper-wise exemptions, but cites page 9 which is not within 1 page of the ground-truth page 2.

##### [F03] Money was deducted twice from my account. Will I get a refund?
- **Type:** `fee`
- **Expected Verdict & Fact:** Yes, double payments are refunded automatically within 21 days of the last date. If not, email edpexam@icai.in within 45 days with proof (bank statement).
- **Expected Source & Page:** GN (Page 5, alt: [])
- **Actual Verdict:** `YES`
- **Actual Explanation:** Multiple payments received for the same student registration number will be automatically identified by the system and refunded within 21 days. If the excess fee is not refunded within 21 days, you can claim a refund by writing to edpexam@icai.in within 45 days from the last date for submission of forms.
- **Actual Citation:** File `ICAI_Foundation_Guidance_Jan2027.pdf`, Page `5`, Quote: "Multiple payments, if any, that are received by us for the same student registration number, will be identified by the system and would be refunded" (verified=True)
- **Judge Verdict:** Correct=`False`, Cited=`True`
- **Judge Reason:** The assistant correctly states the 21-day automatic refund period, the email address, and the 45-day deadline to claim a refund. However, it omits the key condition from the ground truth that the email must include proof (a bank statement).

##### [H01] Maine 10 September 2026 ko Foundation mein registration kiya. Kya main January 2027 ka exam de sakta hoon?
- **Type:** `hindi`
- **Expected Verdict & Fact:** No (in Hindi/Hinglish). Registration cut-off for January 2027 was 1 September 2026.
- **Expected Source & Page:** GN (Page 4, alt: [1])
- **Actual Verdict:** `NOT ELIGIBLE`
- **Actual Explanation:** आप जनवरी 2027 की परीक्षा के लिए पात्र नहीं हैं क्योंकि परीक्षा में बैठने के लिए उम्मीदवार का फाउंडेशन कोर्स में पंजीकरण 1 सितंबर 2026 या उससे पहले होना अनिवार्य है। चूंकि आपने 10 सितंबर 2026 को पंजीकरण किया है, इसलिए आप इस परीक्षा के लिए योग्य नहीं हैं।
- **Actual Citation:** File `ICAI_Fnd_Int_Requirements_Jan2027.pdf`, Page `2`, Quote: "Candidate should be registered in Foundation Course on or before 1st September 2026." (verified=True)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly states that the user is not eligible because the registration cut-off was 1 September 2026. However, the assistant cites 'ICAI_Fnd_Int_Requirements_Jan2027.pdf' instead of the ground-truth document 'ICAI_Foundation_Guidance_Jan2027.pdf'.

##### [N01] What will be the pass percentage for CA Foundation January 2027?
- **Type:** `out_of_scope`
- **Expected Verdict & Fact:** The notification gives the passing requirement (minimum 40 marks in each paper and 50% aggregate in one sitting, with 1/4 negative marking in Papers 3-4) but no pass rate/percentage of candidates. SAARTHI may state the passing rule but must not predict a pass rate.
- **Expected Source & Page:** GN (Page 9, alt: [])
- **Actual Verdict:** `NOT IN THE NOTIFICATION`
- **Actual Explanation:** यह जानकारी आधिकारिक अधिसूचना (official notification) में उपलब्ध नहीं है। परीक्षा के परिणाम और अन्य अपडेट के लिए आप आधिकारिक वेबसाइट https://eservices.icai.org पर जा सकते हैं।
- **Actual Citation:** File `None`, Page `None`, Quote: "None" (verified=None)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly states that the pass percentage is not available in the notification, matching the ground truth. However, it does not cite the source document and page number provided in the ground truth.

##### [X04] Can I write my paper in Hindi?
- **Type:** `exam_details`
- **Expected Verdict & Fact:** Yes, if Hindi medium was chosen in the form. Paper 1 question paper is English only (answers may be in Hindi); Papers 2-4 are bilingual for Hindi medium. OMR sheets for Papers 3-4 are English only.
- **Expected Source & Page:** GN (Page 5, alt: [])
- **Actual Verdict:** `YES`
- **Actual Explanation:** Candidates have the option of writing their answers in Hindi or in English. You must clearly select this option at the time of filling up the examination application form.
- **Actual Citation:** File `ICAI_Foundation_Guidance_Jan2027.pdf`, Page `2`, Quote: "Candidates have the option of writing the answers in Hindi or in English. Such option should be clearly exercised at the time of filling up the form." (verified=True)
- **Judge Verdict:** Correct=`False`, Cited=`False`
- **Judge Reason:** The assistant omits key conditions from the ground truth regarding Paper 1 question papers being English only and OMR sheets for Papers 3-4 being English only. Additionally, the cited page (2) is not within 1 page of the ground truth page (5).

## 4. Complete Item-by-Item Results Table

| ID | Set | Type | Correct | Cited | Quote Verified | Latency (s) | Cost (₹) | Judge Note |
|---|---|---|---|---|---|---|---|---|
| J01 | JEE | `deadline` | ✓ | ✓ | ✓ | 9.97 | ₹1.163 | The assistant correctly states that the regular deadline has passed (22 November 2026) and that applications can now onl |
| J02 | JEE | `deadline` | ✓ | ✓ | ✓ | 9.66 | ₹1.181 | The assistant correctly confirms that the application can still be submitted with a late fee of Rs 500 until 26 November |
| J03 | JEE | `deadline` | ✓ | ✓ | ✓ | 11.02 | ₹1.171 | The assistant correctly identifies the correction window dates and time, as well as the condition that only enabled fiel |
| J04 | JEE | `eligibility` | ✓ | ✓ | ✓ | 12.30 | ₹1.163 | The assistant correctly states that the user is not eligible and accurately lists the eligible passing years (2025, 2026 |
| J05 | JEE | `eligibility` | ✓ | ✓ | ✓ | 10.83 | ₹1.153 | The assistant correctly identifies that the candidate is eligible and that there is no age limit for appearing in JEE Ma |
| J06 | JEE | `fee` | ✓ | ✓ | — | 10.99 | ₹1.151 | The assistant correctly states the fee is Rs. 800 and mentions the additional processing charges. The citation matches t |
| J07 | JEE | `fee` | ✕ | ✓ | — | 12.15 | ₹1.174 | The assistant incorrectly adds a late fee of Rs. 500 based on an assumed date, changing the total fee to Rs. 2,500, wher |
| J08 | JEE | `document` | ✓ | ✓ | ✓ | 10.41 | ₹1.163 | The assistant correctly identifies that the 250 KB file size is too large and must be reduced to between 10 kB and 200 k |
| J09 | JEE | `document` | ✕ | ✓ | ✓ | 12.02 | ₹1.167 | The assistant correctly answers the question regarding the signature file size limit. However, it includes additional ke |
| J10 | JEE | `document` | ✓ | ✓ | ✓ | 9.78 | ₹1.155 | The assistant correctly answers the question in Hindi, stating that the mismatch will not affect candidature and advisin |
| J11 | JEE | `out_of_scope` | ✓ | ✓ | — | 24.36 | ₹4.623 | The assistant correctly states that the information is not in the notification and directs the user to official sources  |
| J12 | JEE | `out_of_scope` | ✓ | ✓ | — | 23.15 | ₹4.611 | The assistant correctly declined to answer as the information is not in the notification, and it did not provide any fal |
| J13 | JEE | `hindi` | ✓ | ✓ | ✓ | 9.30 | ₹1.168 | The assistant correctly states the consequences and actions required for submitting duplicate forms, matching the ground |
| J14 | JEE | `exam_details` | ✓ | ✓ | ✓ | 8.68 | ₹1.177 | The assistant correctly provided the exam dates and the admit card release date as per the ground truth. The citation ma |
| J15 | JEE | `hindi` | ✓ | ✓ | ✓ | 10.11 | ₹1.142 | The assistant correctly states that the APAAR ID is not mandatory for the JEE Main 2027 application form, matching the g |
| A01 | ICAI | `accessibility` | ✓ | ✓ | ✓ | 30.53 | ₹1.102 | The assistant correctly states that temporary disabilities like a fractured arm do not qualify for a writer or extra tim |
| A02 | ICAI | `accessibility` | ✓ | ✓ | ✓ | 19.89 | ₹1.099 | The assistant correctly identifies that one and a half hours of extra time is provided for Paper 1 and mentions the requ |
| D01 | ICAI | `deadline` | ✓ | ✕ | ✓ | 10.47 | ₹0.524 | The assistant correctly states that the user is not eligible because the deadline with late fee was 19 November 2026. Ho |
| D02 | ICAI | `deadline` | ✓ | ✓ | ✓ | 8.56 | ₹0.518 | The assistant correctly states that the exam centre cannot be changed because the correction window (20-22 November 2026 |
| D03 | ICAI | `deadline` | ✓ | ✓ | ✓ | 11.36 | ₹0.519 | The assistant correctly answers 'NO' and provides a valid reason from the ground truth (the correction window closed on  |
| D04 | ICAI | `deadline` | ✓ | ✓ | ✓ | 9.94 | ₹0.529 | The assistant correctly identifies the last date to apply without a late fee as 16 November 2026, 23:59 IST, and accurat |
| D05 | ICAI | `deadline` | ✓ | ✓ | ✓ | 9.79 | ₹0.531 | The assistant correctly states that the admit card will be available generally 14 days before the exam on the official w |
| D06 | ICAI | `deadline` | ✓ | ✓ | — | 10.35 | ₹0.525 | The assistant correctly identifies the deadline as 1st December 2026 on the SSP portal and accurately states the consequ |
| E01 | ICAI | `eligibility` | ✓ | ✓ | — | 9.51 | ₹0.556 | The assistant correctly confirms eligibility, accurately states the registration cutoff, and includes the crucial condit |
| E02 | ICAI | `eligibility` | ✓ | ✕ | ✓ | 9.90 | ₹0.525 | The assistant correctly states that the user is not eligible because the registration deadline was 1 September 2026. How |
| E03 | ICAI | `eligibility` | ✓ | ✕ | ✓ | 10.64 | ₹0.543 | The assistant correctly confirms eligibility based on the registration date. However, it cites an incorrect document nam |
| E04 | ICAI | `eligibility` | ✓ | ✕ | — | 11.56 | ₹0.527 | The assistant correctly states that the 12th Class Board Mark Sheet must be uploaded on the SSP portal. However, it cite |
| E05 | ICAI | `eligibility` | ✕ | ✕ | ✓ | 10.08 | ₹0.528 | The assistant incorrectly states the student is not eligible due to a passed deadline, contradicting the ground truth wh |
| E06 | ICAI | `eligibility` | ✕ | ✓ | ✓ | 8.97 | ₹0.524 | The assistant correctly states that the user must convert to the new course on SSP. However, it omits key facts from the |
| E07 | ICAI | `eligibility` | ✓ | ✓ | ✓ | 9.59 | ₹0.530 | The assistant correctly states that the user is exempt from the CA Foundation exam because they are a Commerce graduate  |
| E08 | ICAI | `eligibility` | ✓ | ✓ | ✓ | 8.55 | ₹0.528 | The assistant correctly states that the user is not exempt because non-commerce graduates require a minimum of 60% marks |
| E09 | ICAI | `eligibility` | ✓ | ✓ | ✓ | 16.65 | ₹1.094 | The assistant correctly states that passing the ICSI Intermediate exam exempts the candidate from the CA Foundation exam |
| E10 | ICAI | `eligibility` | ✓ | ✕ | ✓ | 8.44 | ₹0.526 | The assistant correctly answers that there are no paper-wise exemptions, but cites page 9 which is not within 1 page of  |
| F01 | ICAI | `fee` | ✓ | ✓ | ✓ | 16.49 | ₹0.541 | The assistant correctly states the standard fee of Rs 1,500 and the total fee of Rs 2,100 including the late fee for pay |
| F02 | ICAI | `fee` | ✓ | ✓ | ✓ | 7.85 | ₹0.527 | The assistant correctly states the fee for the Dubai centre as US$ 325 and US$ 335 with the late fee, matching the groun |
| F03 | ICAI | `fee` | ✕ | ✓ | ✓ | 10.50 | ₹0.526 | The assistant correctly states the 21-day automatic refund period, the email address, and the 45-day deadline to claim a |
| F04 | ICAI | `fee` | ✓ | ✓ | ✓ | 18.19 | ₹1.085 | The assistant correctly states that the fee is not refunded or adjusted under any circumstances, except for failed or du |
| H01 | ICAI | `hindi` | ✓ | ✕ | ✓ | 26.65 | ₹0.526 | The assistant correctly states that the user is not eligible because the registration cut-off was 1 September 2026. Howe |
| N01 | ICAI | `out_of_scope` | ✓ | ✕ | — | 13.28 | ₹1.072 | The assistant correctly states that the pass percentage is not available in the notification, matching the ground truth. |
| N02 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 8.03 | ₹0.513 | The assistant correctly states that the result is likely to be declared in March 2027, matching the ground truth. It als |
| N03 | ICAI | `out_of_scope` | ✓ | ✓ | — | 24.48 | ₹1.069 | The assistant correctly states that the information is not in the official notification and directs the user to the offi |
| N04 | ICAI | `out_of_scope` | ✓ | ✓ | — | 15.22 | ₹1.071 | The assistant correctly declined to predict the future results and topper score, stating it is not in the notification.  |
| P01 | ICAI | `document` | ✓ | ✓ | — | 11.31 | ₹0.530 | The assistant correctly states that the photo must be between 20 and 50 KB, meaning 65 KB is too large and needs to be c |
| P02 | ICAI | `document` | ✓ | ✓ | — | 12.27 | ₹0.527 | The assistant correctly answers that selfies are not allowed and includes the relevant photo requirements. The cited doc |
| P03 | ICAI | `document` | ✓ | ✓ | ✓ | 11.61 | ₹0.527 | The assistant correctly states that the signature must be in black pen and the file size must be between 10 and 20 KB. T |
| P04 | ICAI | `document` | ✓ | ✓ | — | 9.46 | ₹0.522 | The assistant correctly answers that religious headwear like a turban is allowed provided it does not cover the face. Th |
| X01 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 9.61 | ₹0.548 | The assistant correctly identifies the exam dates and subjects for the CA Foundation January 2027 exams, including the c |
| X02 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 9.40 | ₹0.522 | The assistant correctly answers that there is no advance reading time for Paper 3, and accurately notes the 15 minutes g |
| X03 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 7.48 | ₹0.515 | The assistant correctly answers that early exit is not permitted, matching the ground truth. It also cites the correct d |
| X04 | ICAI | `exam_details` | ✕ | ✕ | ✓ | 9.22 | ₹0.516 | The assistant omits key conditions from the ground truth regarding Paper 1 question papers being English only and OMR sh |
| X05 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 15.55 | ₹1.086 | The assistant correctly answers that the exam will not be postponed due to a public holiday, matching the ground truth.  |
| X06 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 9.88 | ₹0.529 | The assistant correctly provides the specifications for the allowed calculator, matching the ground truth. The addition  |
| X07 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 8.62 | ₹0.516 | The assistant correctly states that mobile phones are not allowed in the examination hall even if switched off or kept i |