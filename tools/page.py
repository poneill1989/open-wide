# builds index.html from the copy below
import html
CH=[
dict(id='implant',nav='Guided implant',side='l',title='Guided implant',lede='Replacing a missing tooth, with the drill tracked in 3D while it moves.',steps=[
 ('Map the bone','A cone beam CT scan takes about 15 seconds. It returns a 3D map of the jaw: how much bone there is, where the neighbouring roots sit, and where the nerve runs. The implant is positioned on that map before anyone picks up a drill.'),
 ('Aim, live','Dr. Samadian uses a system called X-Guide. Cameras follow markers on the handpiece and on the patient, so a screen shows the drill tip against the plan in real time. If the angle drifts, he sees it and corrects it.'),
 ('Open the channel','A narrow channel is cut to the planned depth, a few millimetres at a time. Because the path is planned around it, the nerve below stays clear.'),
 ('Turn it in','The implant is a titanium screw. Its threads grip straight away. Over the next few months, living bone grows onto the metal and locks it in place.'),
 ('Add the tooth','A small post called an abutment connects the implant to a ceramic crown. The crown is shaped to meet the teeth around it, and made in the practice’s own digital and ceramics lab.')],
 facts=[('What you feel','Placement is a single guided surgery. Navigation can allow a smaller incision, or none.'),('What the evidence says','Across 24 studies, implants placed with live navigation landed within 4° of the planned angle on average, about 4° closer than freehand. <a href="https://diposit.ub.edu/dspace/handle/2445/217849">Jorba-García et al.</a>'),('Worth knowing','Tracking improves accuracy. It doesn’t remove risk, and smoking or uncontrolled diabetes can slow healing.')],src='https://www.sfdentistry.com/services/implant-dentistry/navigational-implant-placement/'),
dict(id='full',nav='All-on-Four',side='r',title='All-on-Four',lede='A whole row of fixed teeth, held by four implants.',steps=[
 ('When a row is failing','Some teeth are gone. Others are loose, broken or drifting. When too few healthy teeth are left to support a bridge, rebuilding the whole arch can be the steadier choice.'),
 ('Clear the arch','The failing teeth come out and the gum and bone are smoothed and cleaned, ready for the new foundation.'),
 ('Four posts, two at an angle','The front pair go in straight. The back pair lean, by up to 45°. Leaning them reaches longer, denser bone and steers around the nerve, so many people can avoid a bone graft.'),
 ('Teeth, usually the same day','In most cases a fixed temporary bridge goes on right after surgery. You go home with teeth, and with soft food on the menu for a while.'),
 ('The final bridge','Bone needs roughly six months to fuse to the implants. Then the temporary is swapped for the final bridge, matched for shape and colour.')],
 facts=[('What you feel','The practice describes using oral sedation, so you’ll need someone to drive you home.'),('What the evidence says','In a review of 800 implants placed this way, tilted and straight implants did equally well: 97.3% survived in both groups. <a href="https://pubmed.ncbi.nlm.nih.gov/23890014/">Read the study</a>'),('Worth knowing','It’s a big step, since any remaining teeth in that arch are removed. Fixed bridges still need daily cleaning and regular checks.')],src='https://www.sfdentistry.com/services/implant-dentistry/all-on-four/'),
dict(id='lanap',nav='LANAP laser',side='l',title='LANAP laser',lede='Treating deep gum disease with light in place of a scalpel.',steps=[
 ('The pocket','Healthy gum hugs the tooth, with a gap of only 1 to 3 mm. Gum disease deepens that gap into a pocket. Bacteria and tartar collect where no brush can reach, and the bone holding the tooth dissolves.'),
 ('Light goes in','A laser fibre slides into the pocket. Its light is tuned to be absorbed by diseased tissue and bacteria, and to leave healthy gum alone. The real beam is infrared, so you’d never see it.'),
 ('Clean the root','With the pocket open, ultrasonic tips shake hardened tartar off the root until the surface is clean enough for gum to hold on to again.'),
 ('Seal it','A second pass with the laser helps form a clot that closes the pocket. The gum is pressed back against the root. There’s nothing to stitch.'),
 ('Regrow','Under that seal the body gets to work. Over the following months gum can reattach, and bone can fill in where it was lost.')],
 facts=[('What you feel','The practice lists one or two sessions of two to three hours, and most people get back to normal within a day.'),('What the evidence says','In 2016 the FDA cleared this laser for regenerating the tissues that hold teeth, when it’s used with the LANAP protocol. <a href="https://www.accessdata.fda.gov/cdrh_docs/pdf15/k151763.pdf">FDA K151763</a>'),('Worth knowing','How much grows back varies from tooth to tooth. Keeping it depends on daily care and regular cleanings.')],src='https://www.sfdentistry.com/services/gum-treatments/lanap-laser-bone-regeneration/'),
dict(id='sinus',nav='Sinus lift',side='r',title='Sinus lift',lede='Growing bone where there wasn’t enough to hold an implant.',steps=[
 ('Not enough height','Above your upper back teeth is an air space, the maxillary sinus. When a tooth is lost, the sinus can sink into the gap it leaves. Here only about 4 mm of bone remains, too little for a standard implant.'),
 ('A small opening','Working through a small opening, ultrasonic instruments cut the bone. The goal is to reach the sinus lining, which is only about a millimetre thick, without tearing it.'),
 ('Lift the lining','Gentle water pressure eases the lining away from the bone and raises it like a tent. That makes a protected space underneath.'),
 ('Fill the space','The space is packed with bone graft. It can be mixed with PRF, a healing concentrate spun from a small sample of your own blood, which binds the grains together.'),
 ('Build on it','The graft matures into bone that can hold an implant. Sometimes the implant goes in at the same visit. Often it’s safer to wait six months or more.')],
 facts=[('What you feel','Local anaesthetic, with oral sedation or laughing gas if you’d like it.'),('What the evidence says','PRF helps soft tissue heal and holds a graft together. On its own it isn’t a reliable way to grow bone, which is why it’s used alongside graft. <a href="https://www.sfdentistry.com/services/gum-treatments/prf-platelet-rich-fibrin/">Dr. Samadian’s page on PRF</a>'),('Worth knowing','A small tear in the lining is the most common complication. It can often be repaired during the same surgery.')],src='https://www.sfdentistry.com/services/implant-dentistry/sinus-elevation/'),
dict(id='veneers',nav='Veneers',side='l',title='Porcelain veneers',lede='A new surface for your smile, about half a millimetre thick.',steps=[
 ('Where it starts','Years of grinding, coffee and small chips leave teeth uneven and dull. The structure underneath is often still sound. It’s the surface that needs help.'),
 ('Design the smile first','The new shapes are drawn on screen before a tooth is touched. The lips, the bite and the proportions of the face all decide how long, how wide and how bright each tooth should be.'),
 ('Make room','A thin layer of enamel comes off the front, so the porcelain can sit flush and not look bulky. When there’s space already, no-prep veneers can skip this step.'),
 ('Shape the porcelain','Each veneer is its own small sculpture. Dr. Samadian designs and makes them himself, with master ceramists beside him in the practice’s lab. Light passes through the porcelain, the way it does through enamel.'),
 ('Bond, and pick a shade','Adhesive goes on, blue light hardens it, and the porcelain and tooth become one piece. Try the shades below.')],
 extra='<div class="ctl" id="shade"><p>Shade <output>BL2</output></p><input type="range" min="0" max="5" step="0.01" value="4" aria-label="Veneer shade, from warm to brightest"><div class="ends"><span>Natural</span><span>Brightest</span></div></div>',
 facts=[('What you feel','Two visits of about two hours each. Most people go straight back to their day.'),('Who makes them','The veneers are designed and made in-house, so the person planning your smile is also at the bench.'),('Worth knowing','Enamel doesn’t grow back, so treat traditional veneers as permanent. If you grind your teeth, a night guard helps protect them.')],src='https://www.sfdentistry.com/services/cosmetic-dentistry/porcelain-veneers/'),
dict(id='airway',nav='Sleep apnea',side='l',title='Sleep apnea',lede='How moving the lower jaw a few millimetres can keep you breathing all night.',steps=[
 ('Awake','Air runs through the nose, behind the soft palate and down past the tongue. While you’re awake, muscle tone holds that passage open without you thinking about it.'),
 ('Asleep','Those muscles relax. In obstructive sleep apnea the tongue and soft palate fall back until the airway closes. Your chest still tries to breathe, but no air gets through.'),
 ('The alarm','Oxygen dips and the brain wakes you just enough to gasp. It can happen dozens of times an hour, and you may remember none of it. A sleep study you do at home can catch the pattern.'),
 ('Bring the jaw forward','A custom appliance clips over the teeth and holds the lower jaw slightly forward. The tongue is attached to the jaw, so it comes along, and the airway stays open.'),
 ('Try it yourself','Slide the jaw forward and watch the air come back. In real life the position is adjusted in tiny steps, then checked with another sleep test.')],
 extra='<div class="ctl" id="jaw"><p>Jaw forward <output>0 mm</output></p><input type="range" min="0" max="10" step="0.1" value="9" aria-label="Lower jaw position in millimetres forward"><div class="ends"><span>Resting</span><span>Forward</span></div></div>',
 facts=[('Why see a dentist','Dr. Samadian is a Diplomate of the American Board of Dental Sleep Medicine. He also uses 3D scans to study the airway.'),('What the evidence says','Sleep medicine guidelines support oral appliances for adults who can’t tolerate CPAP or would rather not use it. <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4481062/">AASM and AADSM guideline</a>'),('Worth knowing','Apnea needs a medical diagnosis, and severe cases often need CPAP. Loud snoring with daytime sleepiness is worth raising with your doctor.')],src='https://www.sfdentistry.com/services/tmj-and-sleep-apnea/sleep-apnea-appliances/'),
]
HUD={
'implant':'<svg viewBox="-60 -60 120 120"><circle r="52"/><circle r="34"/><circle r="16"/><path d="M-58 0H58M0-58V58"/><g class="mk"><circle r="5"/><path d="M-11 0H11M0-11V11"/></g></svg><dl><div><dt>Off plan</dt><dd data-k="a">0.0°</dd></div><div><dt>Depth</dt><dd data-k="d">0.0 mm</dd></div></dl>',
'full':'<div class="time"><i></i><ol><li>Surgery</li><li>Temporary teeth</li><li>Final bridge</li></ol></div><p class="cap">Day one to about six months</p>',
'lanap':'<svg viewBox="0 0 64 150"><rect x="14" y="8" width="10" height="42" class="ok"/><path d="M14 8V148M14 8h16M14 22h9M14 36h9M14 50h16M14 64h9M14 78h9M14 92h16M14 106h9M14 120h9M14 134h16"/><path class="mk" d="M12 0H52"/></svg><dl><div><dt>Pocket depth</dt><dd data-k="v">8 mm</dd></div><div><dt>Healthy</dt><dd>1–3 mm</dd></div></dl>',
'sinus':'<svg viewBox="0 0 64 150"><rect class="fill" x="16" y="8" width="24" height="140"/><path d="M12 148H46M12 28H46" /></svg><dl><div><dt>Bone height</dt><dd data-k="v">4.4 mm</dd></div><div><dt>Implant here needs</dt><dd>12 mm</dd></div></dl>',
'airway':'<canvas width="520" height="170"></canvas><dl><div><dt>Airflow</dt><dd data-k="f">Normal</dd></div><div><dt>Airway</dt><dd data-k="o">Open</dd></div></dl>',
}
o=[]
for c in CH:
    st=''.join(f'<div class="step"><div class="card"><h3><i>{i+1}</i>{h}</h3><p>{p}</p>{c.get("extra","") if i==len(c["steps"])-1 else ""}</div></div>' for i,(h,p) in enumerate(c['steps']))
    fx=''.join(f'<div><h4>{h}</h4><p>{p}</p></div>' for h,p in c['facts'])
    o.append(f'<section class="ch {c["side"]}" id="{c["id"]}"><div class="step title"><div class="card"><h2>{c["title"]}</h2><p class="lede">{c["lede"]}</p></div></div>{st}<div class="step facts"><div class="card"><h3>Before you book</h3>{fx}<p class="more"><a href="{c["src"]}">Read about it on Dr. Samadian’s site</a></p></div></div></section>')
nav=''.join(f'<a href="#{c["id"]}">{c["nav"]}</a>' for c in CH)
idx=''.join(f'<li><a href="#{c["id"]}"><b>{c["title"]}</b><span>{c["lede"]}</span></a></li>' for c in CH)
huds=''.join(f'<div class="hud" data-ch="{k}" aria-hidden="true">{v}</div>' for k,v in HUD.items())
page=f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Open Wide: inside six advanced dental procedures</title>
<meta name="description" content="An unofficial, interactive 3D tour of six advanced procedures performed by San Francisco dentist Dr. Amin Samadian, explained for patients.">
<meta property="og:title" content="Open Wide"><meta property="og:description" content="Six of Dr. Amin Samadian’s most advanced procedures, taken apart in 3D."><meta property="og:image" content="https://poneill1989.github.io/open-wide/share.jpg"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#12040a">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%235c1226'/%3E%3Cpath d='M9 7c3-2 5 0 7 0s4-2 7 0 2 8 0 11-1 8-3 8-1-7-4-7-2 7-4 7-1-5-3-8-3-9 0-11z' fill='%23f6efe2'/%3E%3C/svg%3E">
<link rel="preload" href="fonts/bodoni-moda-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/site.css">
</head>
<body>
<canvas id="gl" aria-hidden="true"></canvas>
<svg id="wires" aria-hidden="true"></svg><div id="labels" aria-hidden="true"></div>{huds}
<div id="load" role="status"><p>Say ahh<span>0%</span></p></div>
<header><a class="mark" href="#top">Open Wide</a><nav aria-label="Procedures">{nav}</nav><button id="lens" type="button" aria-pressed="false" title="Toggle the X-ray lens (X)"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6"/><path d="M13 13l5 5"/></svg>X-ray</button></header>
<main id="top">
<section class="ch hero" id="hero">
<div class="step title"><div class="card"><div><h1><span class="sr">Open wide. </span>Six of Dr. Amin Samadian’s most advanced procedures, taken apart in 3D.</h1><p class="un">An unofficial fan project</p></div><p class="hint fine">Move your cursor over the teeth. It’s an X-ray.</p><p class="hint touch">Tap X-ray, then drag across the teeth.</p></div></div>
<div class="step index"><div class="card"><h2>What would you like to see inside?</h2><ol>{idx}</ol></div></div>
</section>
{''.join(o)}
<section class="ch end l" id="about">
<div class="step"><div class="card wide"><h2>The dentist behind the work</h2>
<p class="lede">Dr. Amin Samadian is a cosmetic and reconstructive dentist in San Francisco. His starting point is that a mouth can’t be treated in isolation: teeth, bite, jaw joints, airway and sleep all affect each other.</p>
<ul class="cred"><li>Diplomate, American Board of Dental Sleep Medicine</li><li>Fellow, International Congress of Oral Implantologists</li><li>Fellow, Misch International Implant Institute</li><li>Fellow, American Academy of Craniofacial Pain</li><li>Doctor of Dental Surgery, University of the Pacific, Arthur A. Dugoni School of Dentistry</li><li>MBA, Haas School of Business, UC Berkeley</li></ul>
<p class="go"><a class="btn" href="https://www.sfdentistry.com/contact/">Book on his official site</a><a href="https://www.sfdentistry.com/about/dr-amin-samadian/">Read his full bio</a></p></div></div>
<footer><p><b>This is an unofficial fan project.</b> It isn’t run, reviewed or endorsed by Dr. Samadian or SF Dentistry. Credentials and procedure details come from <a href="https://www.sfdentistry.com/">sfdentistry.com</a>, read in December 2026.</p><p>The 3D scenes are simplified teaching models with example measurements. They don’t show real patients, and this page isn’t medical advice. Your own dentist can tell you what suits you.</p><p>X-Guide, All-on-4, LANAP and PerioLase are trademarks of their owners. Every model was generated from code. <a href="https://github.com/poneill1989/open-wide">See how it’s made</a></p></footer>
</section>
</main>
<script type="module" src="app.js"></script>
</body>
</html>
'''
open('index.html','w').write(page)
