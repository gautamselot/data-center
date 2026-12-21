// Hindi for users with lang='hi'. Missing strings stay English; add them to HI as needed.
const HI={
'Dispatch entry pending':'डिस्पैच एंट्री बाकी है','Enter the dispatches for these days. If there was no dispatch on a day, mark it.':'इन दिनों की डिस्पैच एंट्री करें। अगर किसी दिन डिस्पैच नहीं हुआ, तो उसे मार्क करें।','No dispatch':'डिस्पैच नहीं हुआ','Enter now':'अभी एंट्री करें',
'Home':'होम','My account':'मेरा खाता','Sign out':'साइन आउट','Data entry':'डेटा एंट्री','Entry':'एंट्री',
'Daily entry':'दैनिक एंट्री','Date':'तारीख','Press':'प्रेस','Status':'स्थिति','Saved':'सेव हुआ','Locked':'लॉक','not entered':'एंट्री नहीं हुई',
'Shift A (Day)':'शिफ्ट A (दिन)','Shift B (Night)':'शिफ्ट B (रात)','Total':'कुल','Daily allowable limit':'दैनिक अनुमत सीमा',
'Shift off (no production)':'शिफ्ट बंद (उत्पादन नहीं)','Off':'बंद','Tick only if the whole shift was off. A reason is required.':'पूरी शिफ्ट बंद हो तभी टिक करें। कारण देना ज़रूरी है।',
'Shift hours: each shift must add up to 12 h, the day to 24 h':'शिफ्ट घंटे: हर शिफ्ट 12 घंटे और पूरा दिन 24 घंटे होना चाहिए','Shift details':'शिफ्ट विवरण',
'Press Input (kg)':'प्रेस इनपुट (किग्रा)','Press Output (kg)':'प्रेस आउटपुट (किग्रा)','Recovery %':'रिकवरी %','Running Hours':'चालू घंटे','Die Change Hours':'डाई चेंज घंटे',
'Power Failure Hours':'बिजली गुल घंटे','Manpower Shortage Hours':'मैनपावर कमी घंटे','Log Shortage Hours':'लॉग कमी घंटे','Breakdown Hours':'ब्रेकडाउन घंटे',
'No Orders in Hand Hours':'ऑर्डर नहीं घंटे','Other Hours (with reasons)':'अन्य घंटे (कारण सहित)','Head Count in Shift':'शिफ्ट में हेड काउंट','Dies Used':'उपयोग किए डाई','Open Orders Run (of the above)':'चालू ऑर्डर (उपरोक्त में से)',
'Limit 30 min':'सीमा 30 मिनट','Limit 60 min':'सीमा 60 मिनट','Limit 0':'सीमा 0',
'Select reason':'कारण चुनें','Select type':'प्रकार चुनें','Breakdown type':'ब्रेकडाउन का प्रकार','Type the reason':'कारण लिखें',
'Manpower Shortage':'मैनपावर की कमी','Log Shortage':'लॉग की कमी','Machine Breakdown':'मशीन ब्रेकडाउन','Weekly Off':'साप्ताहिक बंद','Others':'अन्य',
'Mechanical':'मैकेनिकल','Electrical':'इलेक्ट्रिकल','Mechanical + Electrical':'मैकेनिकल + इलेक्ट्रिकल',
'Shift A off: reason':'शिफ्ट A बंद: कारण','Shift B off: reason':'शिफ्ट B बंद: कारण','Breakdown: reason and action':'ब्रेकडाउन: कारण और कार्रवाई','Other hours: reason and action':'अन्य घंटे: कारण और कार्रवाई',
'Save entry':'एंट्री सेव करें','Lock (final)':'लॉक करें (अंतिम)','Unlock (allow edits)':'अनलॉक करें (बदलाव की अनुमति)',
'Enter your output for one shift. Entering the same shift again updates it until it is authorized.':'एक शिफ्ट का अपना आउटपुट दर्ज करें। अधिकृत होने तक उसी शिफ्ट की एंट्री दोबारा करने पर वह अपडेट हो जाती है।',
'Shift':'शिफ्ट','Shift A':'शिफ्ट A','Shift B':'शिफ्ट B','Day':'दिन','Night':'रात','Workplace':'कार्यस्थल','Machine':'मशीन','Actual output (pcs)':'वास्तविक आउटपुट (नग)',
'pending':'लंबित','authorized':'अधिकृत','Submit entry':'एंट्री जमा करें','Update entry':'एंट्री अपडेट करें','My recent entries':'मेरी हाल की एंट्री','No entries yet.':'अभी कोई एंट्री नहीं।',
'This entry is authorized and locked. Ask your supervisor or HOD.':'यह एंट्री अधिकृत और लॉक है। अपने सुपरवाइज़र या HOD से कहें।',
'Entry submitted':'एंट्री जमा हो गई','Enter the actual output':'वास्तविक आउटपुट दर्ज करें','Entry saved. Form cleared for the next entry':'एंट्री सेव हुई। अगली एंट्री के लिए फ़ॉर्म खाली है',
'Each shift must add up to exactly 12 hours':'हर शिफ्ट ठीक 12 घंटे की होनी चाहिए','Select the breakdown type':'ब्रेकडाउन का प्रकार चुनें','Give a reason for breakdown':'ब्रेकडाउन का कारण लिखें',
'Give a reason for other hours':'अन्य घंटों का कारण लिखें','Select a reason for Shift A being off':'शिफ्ट A बंद होने का कारण चुनें','Select a reason for Shift B being off':'शिफ्ट B बंद होने का कारण चुनें'};
const T=s=>S.u&&S.u.lang=='hi'&&HI[s]||s;
function hiApply(){if(!(S.u&&S.u.lang=='hi'))return;
 document.querySelectorAll('#nav,#sub,#app').forEach(r=>{const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT),L=[];while(w.nextNode())L.push(w.currentNode);
  L.forEach(n=>{const s=n.nodeValue.trim(),h=HI[s],p=n.parentNode;if(!h||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName))return;
   if(p.tagName=='OPTION'&&!p.hasAttribute('value'))p.value=s; // keep the saved value English
   n.nodeValue=n.nodeValue.replace(s,h)});
  r.querySelectorAll('[placeholder]').forEach(e=>{const h=HI[e.getAttribute('placeholder')];if(h)e.placeholder=h})})}
function hiFont(){if(S.u&&S.u.lang=='hi'&&!document.getElementById('hi-font')){const l=document.createElement('link');l.id='hi-font';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;700&display=swap';document.head.appendChild(l)}}