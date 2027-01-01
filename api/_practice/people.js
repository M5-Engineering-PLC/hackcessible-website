/* Made-up applicants. "Mfano", "Jaribio" and "Igizo" are Swahili for example, trial and pretence. */
const first = ["Achieng", "Baraka", "Chebet", "Dafina", "Ekiru", "Fadhili", "Gacheri", "Halima", "Imara", "Jabali", "Kendi", "Lulu", "Makena", "Naliaka", "Otieno", "Pendo", "Rehema", "Sanaa", "Tumaini", "Usha", "Vusha", "Wambui", "Yusra", "Zuri", "Amina", "Bahati", "Cherono", "Damari", "Etyang", "Furaha", "Hawi", "Jelimo", "Koki", "Mumbi"];
const last = ["Mfano", "Jaribio", "Igizo"];
const men = new Set(["Baraka", "Ekiru", "Fadhili", "Jabali", "Otieno", "Tumaini", "Vusha", "Bahati", "Etyang", "Imara"]);
const unis = ["Kenyatta University", "Aga Khan University", "Strathmore University", "University of Nairobi", "Technical University of Kenya", "Jomo Kenyatta University of Agriculture and Technology", "Daystar University"];
const courses = ["MBChB", "Biomedical Engineering", "BSc Computer Science", "Occupational Therapy", "Electrical and Electronics Engineering", "Special Needs Education", "Industrial Design", "Nursing", "BBIT", "Psychology", "Mechanical Engineering"];
const years = ["1st year", "2nd year", "3rd year", "4th year", "5th year or above", "Postgraduate"];
const problems = [
  "My aunt uses a wheelchair and misses clinic days because the matatu stage has no ramp and conductors charge her double. It persists because nobody at the stage is responsible for the kerb. I would start with the two stages nearest the hospital.",
  "Waste is a big problem in our cities. People need to change their attitude and government should do more.",
  "At {uni} the lab instructions are only on a whiteboard, so my classmate with low vision copies from a friend and falls behind. Lecturers think large print costs extra. It doesn't.",
  "Children who are Deaf in our ward reach Class 4 before anyone at school can sign with them. Teachers are moved every two years, so the ones who learn leave."];
const built = [
  "I fixed the pump at my grandmother's farm. The first seal I cut leaked, so I watched where the water came out, cut a thicker one from an old tube and it has run since March.",
  "I started a reading club with six children on Saturdays. Two stopped coming, so I asked them why and we moved it to after church.",
  "I have many ideas for apps and I am a fast learner.",
  "I built a soil sensor that kept shorting out. I sealed the board with candle wax, which cracked, then with nail varnish, which held. The first version used a probe I cut from a coat hanger, and it rusted within two weeks, so the readings drifted and my uncle stopped trusting them. I asked him what he actually looked at in the morning, and it was the colour of the soil, not a number. So I replaced the screen with three small lights: dry, fine and wet. I then left it with him for a month without visiting. When I came back he had moved it to the other end of the plot, because that is where the beans struggle, and he had tied a plastic bag over it for the rain. I had never thought about rain running down the wire. I made a small roof for it from a cut bottle and made the wire drip before it reached the box. It is still there, and a neighbour has asked for one. What I would do differently is go and see the plot before buying a single part."];
const needs = [
  "I would spend a day with them before asking anything, notice what they already do to get round the problem, and then show them something rough and watch their hands. If it was wrong I would throw it away.",
  "I would send them a questionnaire and design from the answers.",
  "I would ask them what is hard, repeat it back to check I had understood, and come back twice with changes.",
  "I would research the disability online and then build the best solution for it."];
const why = [
  "I have only ever built things for marks. I want to build one thing for one person and hear that it is wrong. I can give every Saturday and I know the city well.",
  "I am {name} and I want to grow my skills and network and get a certificate.",
  "My brother stopped using his hearing aid because it whistled. Nobody had asked him. I want to learn to ask properly, and I can teach the team basic sign.",
  "I like that a co-designer is in the team from the start. In my course we meet users at the end. I would bring clinical knowledge and patience."];
const experience = ["", "I grew up with a cousin who has cerebral palsy.", "Two months at a school for the blind as a volunteer.", ""];

module.exports = first.map((f, i) => {
  const name = f + " " + last[i % 3], uni = unis[(i * 5 + (i >> 2)) % 7], fill = (t) => t.replace("{uni}", uni).replace("{name}", f);
  const ref = "HK27-" + (0xA10000 + i * 4099).toString(16).toUpperCase(), older = i === 5;
  return [new Date(Date.UTC(2026, 11, 15 + (i % 14), 6 + (i % 12))), ref, "New", "", "", name, f.toLowerCase() + "@example.com", "+254 700 000 " + String(100 + i), i === 11 ? "" : men.has(f) ? "Male" : "Female",
    uni, courses[(i * 3) % 11], years[(i * 7) % 6], ["Design or making, Research or writing", "Electronics or hardware, Software or coding", "Health or clinical"][i % 3],
    "https://example.com/" + f.toLowerCase(), fill(why[i % 4]), experience[(i * 3) % 4], i % 9 === 4 ? "partly" : "yes", i === 8 ? "A seat near the front. I lip-read." : i === 20 ? "Step-free access to the lab." : "", "Friend", "2026-12-20",
    older ? "" : fill(problems[(i * 3 + 1) % 4]), older ? "" : built[(i * 3 + 2) % 4], older ? "" : needs[(i + (i >> 2)) % 4]];
}).concat([[new Date(), "HK27-7E5700", "New", "", "", "TEST ONLY", "test@example.com", "", "", "", "System check", "", "", "", "Test", "", "yes", "", "", "", "", "", ""]]);
