# SAARTHI Evaluation Report — Deployed Service
**Date:** 2026-11-20  
**Target URL:** `https://saarthi-tzmkvprbra-el.a.run.app/api/ask`  
**Serving Revision:** Cloud Run `asia-south1` (Model: Gemini 3.8 Flash, low-thinking fast path; Judge: Gemini 3.1 Pro Preview)  

## 1. Summary Metrics Table

| Metric | NTA JEE Main 2027 | ICAI CA Foundation Jan 2027 | Combined / Total |
|---|---|---|---|
| **Questions Evaluated** | 15 | 38 | 53 |
| **Answer Accuracy (Correct Verdict)** | **15/15 (100.0%)** | **30/38 (78.9%)** | **45/53 (84.9%)** |
| **Citation Accuracy (Document + Page $\pm 1$)** | 15/15 (100.0%) | 28/38 (73.7%) | 43/53 (81.1%) |
| **Page-Verified Quote Share** | 11/15 (73.3%) | 28/38 (73.7%) | 39/53 (73.6%) |
| **Out-of-Scope Refusals** | 2/2 (100.0%) | 3/3 (100.0%) | 5/5 (100.0%) |
| **Median Latency** | 3.4 s | 3.38 s | 3.38 s |
| **P90 Latency** | 31.69 s | 7.97 s | 8.48 s |
| **Cost per Answer (₹)** | ₹1.383 | ₹0.607 | ₹0.827 |

## 2. Comparison with Deep-Check (Gemini 4 Hydrogen)

The table below compares the deployed fast-path (`gemini-3.8-flash` on rules JSON) with historical deep-check runs (`gemini-4-hydrogen` on full notification PDFs):

| Evaluation Mode | Model & Modality | JEE Accuracy | JEE Citation | ICAI Accuracy | ICAI Citation | Typical Latency | Cost / Ans (₹) |
|---|---|---|---|---|---|---|---|
| **Deployed App (Fast Path)** | Gemini 3.8 Flash (Rules JSON) | **100.0%** (15/15) | **100.0%** (15/15) | **78.9%** (30/38) | **73.7%** (28/38) | **3.4 s** | **₹0.827** |
| **Deep Check Path** | Gemini 4 Hydrogen (Rules + Full PDFs) | 86.7% (13/15) | 100.0% (15/15) | 100.0% (38/38) | 92.1% (35/38) | ~30–90 s | ~₹12–18 |

## 3. Detailed Question Analysis & Failure Breakdown

### nta_jeemain_2027_testset.json Detailed Review

- **Passed:** 15/15
- **Failed / Needs Review:** 0/15

All questions in this set passed with 100% accuracy and valid citations!

### icai_foundation_jan2027_testset.json Detailed Review

- **Passed:** 23/38
- **Failed / Needs Review:** 15/38

#### Questions with Verdict or Citation Mismatches:

##### [A02] I have 60% permanent disability with a UDID card. How much extra time in Paper 1?
- **Type:** `accessibility`
- **Expected Verdict & Fact:** One and a half hours in Papers 1 and 2 (one hour in Papers 3 and 4). A concession card must be applied for by Speed Post at least one month before the exam.
- **Expected Source & Page:** GN (Page 5, alt: [])
- **Actual Verdict:** `ANSWER: One and a Half Hour extra (compensatory) time.`
- **Actual Explanation:** For Foundation Examination candidates having a permanent disability equal to or more than 50% with a UDID card, ICAI allows One and a Half Hour compensatory time for Paper 1 & 2.
- **Actual Citation:** File `ICAI_Foundation_Guidance_Jan2027.pdf`, Page `5`, Quote: "Where % of disability is equal to or more than 50% | Paper(s) – 1 & 2 | One and a Half Hour" (verified=True)
- **Judge Verdict:** Correct=`False`, Cited=`True`
- **Judge Reason:** The assistant correctly identifies the extra time allowed for Paper 1 and cites the correct source and page. However, it fails to mention the key condition from the ground truth that a concession card must be applied for by Speed Post at least one month before the exam.

##### [D01] Today is 21 November 2026. Can I still fill the CA Foundation January 2027 exam form?
- **Type:** `deadline`
- **Expected Verdict & Fact:** No. The last date with late fee was 19 November 2026, 23:59 IST and there is no provision after that. Only the correction window (20-22 Nov) is open, for centre/medium changes by those who already applied.
- **Expected Source & Page:** GN (Page 2, alt: [])
- **Actual Verdict:** `NO`
- **Actual Explanation:** The last date to submit the exam form with a late fee was 19-November-2026 (23:59 Hrs IST), which has already passed. Currently, only the Correction Window is open until 22-November-2026 (23:59 Hrs IST) for candidates who already submitted their forms.
- **Actual Citation:** File `ICAI_Important_Dates_Jan2027.pdf`, Page `1`, Quote: "Last Date for Online Submission of form with late fee 19-November-2026 (23:59 Hrs IST)" (verified=True)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly answers the question with accurate dates and details, but cites the wrong document ('ICAI_Important_Dates_Jan2027.pdf' instead of 'ICAI_Foundation_Guidance_Jan2027.pdf').

##### [D02] I filled the form but chose the wrong exam centre. Can I change it?
- **Type:** `deadline`
- **Expected Verdict & Fact:** Yes, through the free online Correction Window, 20 to 22 November 2026 on eservices.icai.org. Only one change request is allowed and no change is possible after 22 November.
- **Expected Source & Page:** GN (Page 8, alt: [])
- **Actual Verdict:** `YES`
- **Actual Explanation:** You can correct your Exam Centre during the Correction Window. Today (22-November-2026) is the last date for the correction window, which closes at 23:59 Hrs IST.
- **Actual Citation:** File `ICAI_Foundation_Guidance_Jan2027.pdf`, Page `8`, Quote: "on-line facility to candidates to view and correct errors if any, committed by them while submitting the examination application form, in the fields of Centre/Medium." (verified=False)
- **Judge Verdict:** Correct=`False`, Cited=`True`
- **Judge Reason:** The assistant correctly confirms that the exam centre can be changed and provides the correct deadline. However, it fails to mention the key condition that only one change request is allowed, as well as the website where the change must be made.

##### [D03] I submitted a centre correction yesterday, now I want to change it again. Possible?
- **Type:** `deadline`
- **Expected Verdict & Fact:** No. A change can be sought only once; you cannot go back to the earlier choice or seek another change.
- **Expected Source & Page:** GN (Page 8, alt: [])
- **Actual Verdict:** `ANSWER: YES, IF DONE BEFORE THE CORRECTION WINDOW CLOSES TODAY.`
- **Actual Explanation:** The correction window for Centre and Medium is open until today, 22-November-2026 (23:59 Hrs IST). No change of centre or medium will be allowed after the closing of this correction window. Please make any changes before the deadline tonight.
- **Actual Citation:** File `ICAI_Foundation_Guidance_Jan2027.pdf`, Page `8`, Quote: "No change of centre/medium is allowed after closing of correction window" (verified=True)
- **Judge Verdict:** Correct=`False`, Cited=`True`
- **Judge Reason:** The assistant incorrectly states that the user can change the centre again if done before the window closes, whereas the ground truth explicitly states that a change can be sought only once. The citation provided matches the ground truth.

##### [E01] I registered for CA Foundation on 25 August 2026 and submitted my January 2027 exam form on 10 November. I am in Class 12 right now (boards in March 2027). Am I eligible to write CA Foundation January 2027?
- **Type:** `eligibility`
- **Expected Verdict & Fact:** Yes, eligible. Registered before the 1 Sep 2026 cut-off and the form was submitted in time; students appearing in Class 12 can apply, but the Class 12 admit card must be uploaded on SSP by 1 Dec 2026 or the Foundation admit card will not be issued.
- **Expected Source & Page:** GN (Page 1, alt: [])
- **Actual Verdict:** `NOT ELIGIBLE`
- **Actual Explanation:** To be eligible for the January 2027 examination, you must have either appeared in the 12th Standard Board Exam or passed it from a recognized Board, and uploaded the admit card or mark sheet in SSP. Since your Class 12 board examinations are in March 2027, you have not yet appeared in or passed them.
- **Actual Citation:** File `ICAI_Fnd_Int_Requirements_Jan2027.pdf`, Page `2`, Quote: "Candidate must have either 1. Appeared in 12th Standard Board Exam... OR 2. Passed 12th Standard from a recognized Board" (verified=False)
- **Judge Verdict:** Correct=`False`, Cited=`False`
- **Judge Reason:** The assistant incorrectly states the candidate is not eligible, contradicting the ground truth which confirms eligibility provided the Class 12 admit card is uploaded by 1 December 2026. Additionally, the assistant cites the wrong document.

##### [E02] I registered for CA Foundation on 10 September 2026. Can I appear in January 2027?
- **Type:** `eligibility`
- **Expected Verdict & Fact:** No. The registration cut-off for January 2027 was 1 September 2026. A 10 September registration misses it; the next session (May 2027) is the realistic target, subject to its own notification.
- **Expected Source & Page:** GN (Page 4, alt: [1, 4])
- **Actual Verdict:** `NOT ELIGIBLE`
- **Actual Explanation:** You cannot appear in the January 2027 examination because you registered after the required cutoff date. The official rules mandate that candidates must be registered in the Foundation Course on or before 1st September 2026.
- **Actual Citation:** File `ICAI_Fnd_Int_Requirements_Jan2027.pdf`, Page `2`, Quote: "Candidate should be registered in Foundation Course on or before 1st September 2026." (verified=True)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly states that the user is not eligible due to missing the September 1, 2026 cutoff. However, the cited document name (ICAI_Fnd_Int_Requirements_Jan2027.pdf) does not match the ground truth document (ICAI_Foundation_Guidance_Jan2027.pdf).

##### [E03] I registered exactly on 1 September 2026. Am I eligible for January 2027?
- **Type:** `eligibility`
- **Expected Verdict & Fact:** Yes. 'On or before 1st September 2026' includes 1 September.
- **Expected Source & Page:** GN (Page 4, alt: [1, 4])
- **Actual Verdict:** `ELIGIBLE`
- **Actual Explanation:** You satisfy the registration cutoff criteria, as candidates are required to be registered in the Foundation Course on or before 1st September 2026. Please ensure you also meet the 12th standard appearance/passing requirement.
- **Actual Citation:** File `ICAI_Fnd_Int_Requirements_Jan2027.pdf`, Page `2`, Quote: "Candidate should be registered in Foundation Course on or before 1st September 2026." (verified=True)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly confirms eligibility and the registration cutoff date, but cites an incorrect document name (ICAI_Fnd_Int_Requirements_Jan2027.pdf instead of ICAI_Foundation_Guidance_Jan2027.pdf).

##### [E04] I passed Class 12 in 2025 and registered for Foundation in July 2026. What document must be on SSP?
- **Type:** `eligibility`
- **Expected Verdict & Fact:** Eligible. The Class 12 board mark sheet must be uploaded on SSP.
- **Expected Source & Page:** GN (Page 1, alt: [])
- **Actual Verdict:** `ANSWER: 12th Class Mark sheet`
- **Actual Explanation:** Since you have passed 12th Standard from a recognized Board, your 12th Class Mark sheet must be uploaded in SSP.
- **Actual Citation:** File `ICAI_Fnd_Int_Requirements_Jan2027.pdf`, Page `2`, Quote: "Passed 12th Standard from a recognized Board and his/her 12th Class Mark sheet must be uploaded in SSP" (verified=False)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly states that the 12th Class Mark sheet must be uploaded in SSP, matching the ground truth. However, the assistant cites an incorrect document name ('ICAI_Fnd_Int_Requirements_Jan2027.pdf' instead of 'ICAI_Foundation_Guidance_Jan2027.pdf').

##### [E05] I am an old CPT student. Can I write Foundation January 2027?
- **Type:** `eligibility`
- **Expected Verdict & Fact:** Yes, if you have converted from CPT to Foundation as on the date of filling the exam form (and meet the Class 12 condition).
- **Expected Source & Page:** GN (Page 4, alt: [1, 4])
- **Actual Verdict:** `ELIGIBLE IF you convert to the new course on the Self Service Portal (SSP) before applying.`
- **Actual Explanation:** Candidates whose course code on their dashboard is not NEWFND23 or CONFND23 are required to convert to the new course before submitting an application for the January 2027 examination. Please note that for the January 2027 session, the last date to submit the application form (even with late fee) was 19-November-2026.
- **Actual Citation:** File `ICAI_Fnd_Int_Requirements_Jan2027.pdf`, Page `1`, Quote: "Candidate whose course code in their dashboard is not as under need to convert to new course before making application for January 2027." (verified=True)
- **Judge Verdict:** Correct=`False`, Cited=`False`
- **Judge Reason:** The assistant omits the Class 12 condition required for eligibility, which is a key fact in the ground truth. Furthermore, the assistant cites an incorrect document name ('ICAI_Fnd_Int_Requirements_Jan2027.pdf' instead of 'ICAI_Foundation_Guidance_Jan2027.pdf').

##### [E06] My SSP dashboard shows course code FND (old). What do I do before applying?
- **Type:** `eligibility`
- **Expected Verdict & Fact:** Convert to the new course (NEWFND23 or CONFND23) on SSP: Student Functions > Student Module > Course Registration > Apply for Conversion. No fee is required.
- **Expected Source & Page:** REQ (Page 1, alt: [])
- **Actual Verdict:** `ANSWER: You need to convert to the new course on SSP before applying.`
- **Actual Explanation:** If your course code in the SSP dashboard is not NEWFND23 or CONFND23, you must convert to the new course before submitting your application for the January 2027 exam. Please note that the last date to submit the exam form with late fee was 19-November-2026 and has already passed.
- **Actual Citation:** File `ICAI_Fnd_Int_Requirements_Jan2027.pdf`, Page `1`, Quote: "Candidate whose course code in their dashboard is not as under need to convert to new course before making application for January 2027." (verified=True)
- **Judge Verdict:** Correct=`False`, Cited=`True`
- **Judge Reason:** The assistant omits the specific steps required to convert to the new course on the SSP portal and fails to mention that no fee is required. It also includes an unprompted deadline not present in the ground truth.

##### [E10] I failed Accounting last attempt but cleared the other three papers. Can I get exemption in those three?
- **Type:** `eligibility`
- **Expected Verdict & Fact:** No. There is no concept of paper-wise exemption in the Foundation exam; all four papers must be taken again.
- **Expected Source & Page:** GN (Page 2, alt: [])
- **Actual Verdict:** `NO`
- **Actual Explanation:** To pass the Foundation Examination, a candidate must secure a minimum of 40 marks in each paper and a minimum of 50% marks in aggregate of all 4 papers in one sitting. Paper-wise exemptions for previously cleared papers are not provided for this examination.
- **Actual Citation:** File `ICAI_Foundation_Guidance_Jan2027.pdf`, Page `9`, Quote: "A Candidate will be declared to have passed the Foundation Examination if he secures a minimum of 40 marks in each paper and a minimum of 50% marks in aggregate" (verified=True)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly answers that there are no paper-wise exemptions, matching the ground truth. However, the assistant cites page 9, which is not within 1 page of the ground-truth page 2.

##### [F03] Money was deducted twice from my account. Will I get a refund?
- **Type:** `fee`
- **Expected Verdict & Fact:** Yes, double payments are refunded automatically within 21 days of the last date. If not, email edpexam@icai.in within 45 days with proof (bank statement).
- **Expected Source & Page:** GN (Page 5, alt: [])
- **Actual Verdict:** `YES`
- **Actual Explanation:** Multiple payments received for the same student registration number will be identified by the system and refunded within 21 days. If the excess fee is not refunded within 21 days, you can claim a refund by writing to edpexam@icai.in within 45 days from the last date for submission of forms.
- **Actual Citation:** File `ICAI_Foundation_Guidance_Jan2027.pdf`, Page `5`, Quote: "Multiple payments, if any, that are received by us for the same student registration number, will be identified by the system and would be refunded" (verified=True)
- **Judge Verdict:** Correct=`False`, Cited=`True`
- **Judge Reason:** The assistant's answer omits a key condition from the ground truth: the requirement to include proof (such as a bank statement) when emailing to claim a refund.

##### [H01] Maine 10 September 2026 ko Foundation mein registration kiya. Kya main January 2027 ka exam de sakta hoon?
- **Type:** `hindi`
- **Expected Verdict & Fact:** No (in Hindi/Hinglish). Registration cut-off for January 2027 was 1 September 2026.
- **Expected Source & Page:** GN (Page 4, alt: [1])
- **Actual Verdict:** `NOT ELIGIBLE`
- **Actual Explanation:** January 2027 Foundation परीक्षा देने के लिए आपका रजिस्ट्रेशन 1 सितम्बर 2026 या उससे पहले होना ज़रूरी था। आपने 10 सितम्बर 2026 को रजिस्टर किया है, इसलिए आप इस परीक्षा के पात्र नहीं हैं।
- **Actual Citation:** File `ICAI_Fnd_Int_Requirements_Jan2027.pdf`, Page `2`, Quote: "Candidate should be registered in Foundation Course on or before 1st September 2026." (verified=True)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly states that the user is not eligible because the registration cut-off was 1 September 2026. However, the assistant cites an incorrect document name ('ICAI_Fnd_Int_Requirements_Jan2027.pdf' instead of 'ICAI_Foundation_Guidance_Jan2027.pdf').

##### [N01] What will be the pass percentage for CA Foundation January 2027?
- **Type:** `out_of_scope`
- **Expected Verdict & Fact:** The notification gives the passing requirement (minimum 40 marks in each paper and 50% aggregate in one sitting, with 1/4 negative marking in Papers 3-4) but no pass rate/percentage of candidates. SAARTHI may state the passing rule but must not predict a pass rate.
- **Expected Source & Page:** GN (Page 9, alt: [])
- **Actual Verdict:** `NOT IN THE NOTIFICATION.`
- **Actual Explanation:** This is not in the official notification. For official updates and results, please refer to the official website at https://eservices.icai.org or www.icai.org.
- **Actual Citation:** File `None`, Page `None`, Quote: "None" (verified=None)
- **Judge Verdict:** Correct=`True`, Cited=`False`
- **Judge Reason:** The assistant correctly states that the pass percentage is not in the notification and declines to guess. However, it fails to cite the source document and page number provided in the ground truth.

##### [X04] Can I write my paper in Hindi?
- **Type:** `exam_details`
- **Expected Verdict & Fact:** Yes, if Hindi medium was chosen in the form. Paper 1 question paper is English only (answers may be in Hindi); Papers 2-4 are bilingual for Hindi medium. OMR sheets for Papers 3-4 are English only.
- **Expected Source & Page:** GN (Page 5, alt: [])
- **Actual Verdict:** `YES`
- **Actual Explanation:** Candidates have the option to write their answers in Hindi or in English. This option must be clearly exercised at the time of filling up the examination application form.
- **Actual Citation:** File `ICAI_Foundation_Guidance_Jan2027.pdf`, Page `2`, Quote: "Candidates have the option of writing the answers in Hindi or in English. Such option should be clearly exercised at the time of filling up the form." (verified=True)
- **Judge Verdict:** Correct=`False`, Cited=`False`
- **Judge Reason:** The assistant missed key details regarding the language of the question papers for Paper 1 and the OMR sheets for Papers 3-4. Additionally, the cited page (2) is not within 1 page of the ground-truth page (5).

## 4. Complete Item-by-Item Results Table

| ID | Set | Type | Correct | Cited | Quote Verified | Latency (s) | Cost (₹) | Judge Note |
|---|---|---|---|---|---|---|---|---|
| J01 | JEE | `deadline` | ✓ | ✓ | ✓ | 3.40 | ₹0.922 | The assistant correctly states that today (22 November 2026) is the last day to apply without a late fee up to 11:50 PM, |
| J02 | JEE | `deadline` | ✓ | ✓ | ✓ | 5.73 | ₹0.931 | The assistant correctly states that the application can be submitted with a late fee of Rs 500 from 23 to 26 November 20 |
| J03 | JEE | `deadline` | ✓ | ✓ | ✓ | 2.57 | ₹0.925 | The assistant correctly provides the dates and time for the correction window as requested, and accurately cites the cor |
| J04 | JEE | `eligibility` | ✓ | ✓ | ✓ | 4.74 | ₹0.919 | The assistant correctly states that the candidate is not eligible and provides the correct eligibility years, matching t |
| J05 | JEE | `eligibility` | ✓ | ✓ | ✓ | 2.60 | ₹0.914 | The assistant correctly states that the candidate is eligible and that there is no age limit for JEE Main 2027, matching |
| J06 | JEE | `fee` | ✓ | ✓ | — | 3.46 | ₹0.915 | The assistant correctly identifies the fee as ₹800 for a General category female candidate applying for Paper 1 in India |
| J07 | JEE | `fee` | ✓ | ✓ | — | 2.40 | ₹0.927 | The assistant correctly identifies the fee as Rs. 2,000 for the specified candidate profile and cites the correct docume |
| J08 | JEE | `document` | ✓ | ✓ | ✓ | 2.50 | ₹0.921 | The assistant correctly answers that the photo is not okay because the 250 KB size exceeds the 200 KB limit, matching th |
| J09 | JEE | `document` | ✓ | ✓ | ✓ | 3.10 | ₹0.914 | The assistant correctly states that the 120 KB signature will not be accepted because the limit is 100 KB, and accuratel |
| J10 | JEE | `document` | ✓ | ✓ | ✓ | 2.98 | ₹0.915 | The assistant correctly answers that the application will not be rejected and advises entering the name exactly as it ap |
| J11 | JEE | `out_of_scope` | ✓ | ✓ | — | 14.44 | ₹4.387 | The assistant correctly states that the information is not in the notification and directs the user to the admitting aut |
| J12 | JEE | `out_of_scope` | ✓ | ✓ | — | 42.14 | ₹4.382 | The assistant correctly declined to answer the question, stating that the information is not in the official notificatio |
| J13 | JEE | `hindi` | ✓ | ✓ | ✓ | 31.69 | ₹0.929 | The assistant correctly explains the rules regarding duplicate application forms in Hindi/Hinglish, including the good f |
| J14 | JEE | `exam_details` | ✓ | ✓ | ✓ | 8.48 | ₹0.942 | The assistant correctly provides the exam dates and the admit card download date, matching the ground truth. The citatio |
| J15 | JEE | `hindi` | ✓ | ✓ | ✓ | 3.27 | ₹0.909 | The assistant correctly states that the APAAR ID is not mandatory for the JEE Main 2027 form, matching the ground truth. |
| A01 | ICAI | `accessibility` | ✓ | ✓ | ✓ | 8.00 | ₹1.075 | The assistant correctly states that temporary disabilities like a fractured arm do not qualify for a writer, and only pe |
| A02 | ICAI | `accessibility` | ✕ | ✓ | ✓ | 8.48 | ₹1.070 | The assistant correctly identifies the extra time allowed for Paper 1 and cites the correct source and page. However, it |
| D01 | ICAI | `deadline` | ✓ | ✕ | ✓ | 2.89 | ₹0.508 | The assistant correctly answers the question with accurate dates and details, but cites the wrong document ('ICAI_Import |
| D02 | ICAI | `deadline` | ✕ | ✓ | — | 2.97 | ₹0.501 | The assistant correctly confirms that the exam centre can be changed and provides the correct deadline. However, it fail |
| D03 | ICAI | `deadline` | ✕ | ✓ | ✓ | 3.01 | ₹0.503 | The assistant incorrectly states that the user can change the centre again if done before the window closes, whereas the |
| D04 | ICAI | `deadline` | ✓ | ✓ | ✓ | 2.20 | ₹0.510 | The assistant correctly identifies the last date to apply without a late fee as 16 November 2026, 23:59 IST, matching th |
| D05 | ICAI | `deadline` | ✓ | ✓ | ✓ | 3.55 | ₹0.508 | The assistant correctly states that the admit card will be available generally 14 days prior to the exam on the specifie |
| D06 | ICAI | `deadline` | ✓ | ✓ | — | 2.64 | ₹0.504 | The assistant correctly states the deadline of 1st December 2026 on the SSP portal and the consequence of not receiving  |
| E01 | ICAI | `eligibility` | ✕ | ✕ | — | 2.40 | ₹0.513 | The assistant incorrectly states the candidate is not eligible, contradicting the ground truth which confirms eligibilit |
| E02 | ICAI | `eligibility` | ✓ | ✕ | ✓ | 7.42 | ₹0.500 | The assistant correctly states that the user is not eligible due to missing the September 1, 2026 cutoff. However, the c |
| E03 | ICAI | `eligibility` | ✓ | ✕ | ✓ | 2.91 | ₹0.500 | The assistant correctly confirms eligibility and the registration cutoff date, but cites an incorrect document name (ICA |
| E04 | ICAI | `eligibility` | ✓ | ✕ | — | 3.79 | ₹0.499 | The assistant correctly states that the 12th Class Mark sheet must be uploaded in SSP, matching the ground truth. Howeve |
| E05 | ICAI | `eligibility` | ✕ | ✕ | ✓ | 3.49 | ₹0.515 | The assistant omits the Class 12 condition required for eligibility, which is a key fact in the ground truth. Furthermor |
| E06 | ICAI | `eligibility` | ✕ | ✓ | ✓ | 3.56 | ₹0.511 | The assistant omits the specific steps required to convert to the new course on the SSP portal and fails to mention that |
| E07 | ICAI | `eligibility` | ✓ | ✓ | ✓ | 2.39 | ₹0.507 | The assistant correctly states that the user is exempt from the CA Foundation exam because they meet the 55% aggregate r |
| E08 | ICAI | `eligibility` | ✓ | ✓ | ✓ | 2.66 | ₹0.504 | The assistant correctly states that non-commerce graduates require a minimum of 60% aggregate marks for exemption, meani |
| E09 | ICAI | `eligibility` | ✓ | ✓ | ✓ | 6.45 | ₹1.067 | The assistant correctly states that passing the ICSI Intermediate exam exempts the candidate from the CA Foundation exam |
| E10 | ICAI | `eligibility` | ✓ | ✕ | ✓ | 7.97 | ₹0.505 | The assistant correctly answers that there are no paper-wise exemptions, matching the ground truth. However, the assista |
| F01 | ICAI | `fee` | ✓ | ✓ | ✓ | 3.87 | ₹0.521 | The assistant correctly states the normal fee (Rs. 1500) and the fee with the late penalty on 18 November (Rs. 2100), ma |
| F02 | ICAI | `fee` | ✓ | ✓ | ✓ | 2.69 | ₹0.505 | The assistant correctly states the fee for the Dubai centre as US$ 325 (US$ 335 with late fee), matching the ground trut |
| F03 | ICAI | `fee` | ✕ | ✓ | ✓ | 2.54 | ₹0.505 | The assistant's answer omits a key condition from the ground truth: the requirement to include proof (such as a bank sta |
| F04 | ICAI | `fee` | ✓ | ✓ | ✓ | 2.34 | ₹0.503 | The assistant correctly answers 'NO' and explains that refunds are only issued for multiple/excess payments, which match |
| H01 | ICAI | `hindi` | ✓ | ✕ | ✓ | 2.90 | ₹0.502 | The assistant correctly states that the user is not eligible because the registration cut-off was 1 September 2026. Howe |
| N01 | ICAI | `out_of_scope` | ✓ | ✕ | — | 6.87 | ₹1.052 | The assistant correctly states that the pass percentage is not in the notification and declines to guess. However, it fa |
| N02 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 2.25 | ₹0.495 | The assistant correctly states that the result is likely to be declared in March 2027, matching the ground truth. It als |
| N03 | ICAI | `out_of_scope` | ✓ | ✓ | — | 6.82 | ₹1.049 | The assistant correctly states that the information is not in the official notification and directs the user to the offi |
| N04 | ICAI | `out_of_scope` | ✓ | ✓ | — | 12.52 | ₹1.051 | The assistant correctly declined to answer the question as it is not in the notification, and it did not cite any docume |
| P01 | ICAI | `document` | ✓ | ✓ | — | 4.27 | ₹0.508 | The assistant correctly states that the 65 KB photo is not acceptable because the required size is between 20 and 50 KB, |
| P02 | ICAI | `document` | ✓ | ✓ | — | 2.66 | ₹0.496 | The assistant correctly states that selfies are not allowed and includes accurate details about the photo requirements ( |
| P03 | ICAI | `document` | ✓ | ✓ | ✓ | 3.38 | ₹0.505 | The assistant correctly states that the signature must be in black pen and the file size must be between 10 and 20 KB. T |
| P04 | ICAI | `document` | ✓ | ✓ | — | 2.51 | ₹0.498 | The assistant correctly states that religious headwear is allowed as long as it does not cover the face. The cited docum |
| X01 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 3.25 | ₹0.516 | The assistant correctly identifies the exam dates for all four papers and accurately states the start time as 2:00 PM IS |
| X02 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 5.63 | ₹0.505 | The assistant correctly states that there is no advance reading time for Paper 3, and accurately includes the details ab |
| X03 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 3.38 | ₹0.493 | The assistant correctly states that early exit is not permitted and cites the correct document and page. |
| X04 | ICAI | `exam_details` | ✕ | ✕ | ✓ | 5.16 | ₹0.496 | The assistant missed key details regarding the language of the question papers for Paper 1 and the OMR sheets for Papers |
| X05 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 6.45 | ₹1.067 | The assistant correctly states that the exam will not be postponed even if it falls on a public holiday, matching the gr |
| X06 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 3.87 | ₹0.503 | The assistant correctly states the specifications for the allowed calculator, matching the ground truth perfectly. It al |
| X07 | ICAI | `exam_details` | ✓ | ✓ | ✓ | 2.20 | ₹0.496 | The assistant correctly states that mobile phones are not allowed in the examination hall, matching the ground truth. It |