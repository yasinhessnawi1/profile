// The CV's words, in English and Norwegian. Kept next to the template so the CV can
// be edited and rebuilt on its own: `node scripts/cv/build.mjs`.
export const CV = {
  en: {
    lang: 'en',
    role: 'AI engineer · Software developer',
    place: 'Kristiansand, Norway',
    profileT: 'Profile',
    profile: 'AI engineer and M.Sc. student in Artificial Intelligence at the University of Agder, graduating June 2027. I build AI agents and the checks around them: tool-using LLM agents, deterministic gates and sandboxes, and the evaluations that show whether they work. Co-founder and CEO of Safe Media AI, where I lead Declassifai, winner of the NTNU Eureka Prize 2025. Open to opportunities from summer 2027.',
    experienceT: 'Experience',
    experience: [
      { role: 'AI Developer Intern', org: 'Green Norway', place: 'Kristiansand', when: '08/2026 – now', dot: 'green', points: [
        'Extending Lumi, the LLM agent in the GreenSight energy platform, so it fetches and processes user data through tools without the model ever seeing the values.',
        'Building AI automation of the development workflow in GitHub Actions: code review, fixing blocking issues, resolving merge conflicts and auto-merge.',
        'Migrating integrations to Azure Functions, covered by 500+ automated tests.'] },
      { role: 'Co-founder and CEO', org: 'Safe Media AI AS', place: 'Declassifai · declassifai.com', when: '01/2025 – now', dot: 'coral', points: [
        'Lead product and engineering of Declassifai, an AI platform that finds and redacts personal data in documents and images with 91%+ detection accuracy.',
        'End-to-end encrypted processing with no data storage, running on Azure Norway East; piloted with Mattilsynet (the Norwegian Food Safety Authority).',
        'Won the NTNU Eureka Prize 2025 and an Innovasjon Norge commercialisation grant 2026.'] },
      { role: 'Teaching Assistant', org: 'NTNU', place: 'Gjøvik', when: '07/2024 – 12/2024', dot: 'cyan', points: [
        'Prepared and ran programming labs in the data engineering courses; helped students with lecture content and debugging, graded assignments with written feedback and ran exam practice sessions.'] },
      { role: 'Student Assistant', org: 'NTNU', place: 'Gjøvik', when: '01/2024 – 06/2024', dot: 'cyan', points: [
        'Supported students in programming and algorithms courses: class projects, debugging, code review and exam preparation.'] },
      { role: 'Barista', org: 'Frk. Lovise', place: 'Sandnessjøen', when: '07/2021 – 09/2023', dot: 'warm', points: [
        'Ran opening routines, the till and stock, and built Frk. Economy, a budgeting and accounting app for the café, as a university project.'] },
    ],
    projectsT: 'Selected projects',
    projects: [
      { title: 'physgate', meta: 'UiA specialisation project · SFI CELECT', when: '2026 – now', dot: 'cyan', text: 'An agent harness for hardware–software co-design. A deterministic orchestrator dispatches domain agents with paired reviewers behind a physics gate of seven deterministic checks. Rules are enforced by hooks and an OS sandbox, not prompts: in 755 bypass attempts, none wrote to a protected path.', tags: 'Python · pint · SymPy · Claude Code' },
      { title: 'Open Personas', meta: 'Open core · MIT engine', when: '2025 – now', dot: 'violet', text: 'An open-source agentic AI platform: typed, versioned memory, a user-scoped knowledge graph, autonomy behind consent gates, real-time voice, MCP tool use across 300+ servers and ten model providers.', tags: 'Python · FastAPI · Next.js · pgvector · LiveKit · MCP' },
      { title: 'RL agent for Chinese Checkers', meta: 'IKT460', when: '2026', dot: 'warm', text: '2nd of 24 teams in the course tournament, with the highest average pin completion (9.5 of 10). A residual network warm-started on heuristic and search-labelled positions, improved by self-play, playing through Gumbel Monte Carlo tree search.', tags: 'PyTorch · RL · Gumbel MCTS' },
      { title: 'Graph Tsetlin Machine · Hex', meta: '', when: '2025 – now', dot: 'cyan', text: 'Interpretable, clause-based winner prediction for Hex, CUDA-accelerated.', tags: 'Tsetlin machines · CUDA' },
      { title: 'Persona-RAG', meta: 'Independent research', when: '2026', dot: 'violet', text: 'Replicated persona-vector extraction on Gemma-2-9B, then showed it does not transfer to multi-turn drift detection; evaluated typed-memory retrieval on a 360-transcript probe suite.', tags: 'Gemma-2-9B · RAG · Interpretability' },
      { title: 'GLive', meta: 'GitHub to Live', when: '2025 – now', dot: 'green', text: 'Clone and run any GitHub project with one command: AI-powered setup, dependency management, security scanning and a PWA dashboard.', tags: 'Go · Next.js · Docker' },
    ],
    educationT: 'Education',
    education: [
      { title: 'M.Sc. in Technology (Sivilingeniør), Artificial Intelligence', org: 'University of Agder', place: 'Grimstad', when: '2025 – 2027', note: 'Expected June 2027.' },
      { title: 'B.Eng. Data Engineering: Programming and Cybersecurity', org: 'NTNU', place: 'Gjøvik', when: '2022 – 2025', note: 'Bachelor thesis Hide Me AI, graded A; it became Declassifai.' },
      { title: 'Upper secondary education', org: 'Sandnessjøen videregående skole', place: 'Sandnessjøen', when: '2019 – 2022', note: '' },
    ],
    honoursT: 'Honours and certificates',
    honours: [
      ['Eureka Prize, NTNU', 'Nov 2025', 'For the bachelor thesis Hide Me AI (now Declassifai).'],
      ['Commercialisation grant, Innovasjon Norge', '2026', 'Awarded to Safe Media AI for Declassifai.'],
      ['2nd of 24 teams, IKT460 RL tournament, UiA', '2026', ''],
      ['LAOS, training for learning assistants, NTNU', '2024', ''],
    ],
    skillsT: 'Skills',
    skills: [
      ['Languages', 'Python, Go, TypeScript/JavaScript, Java, Kotlin, C/C++, SQL'],
      ['AI/ML', 'PyTorch, NLP, computer vision, RL, Tsetlin machines, RAG, LLM agents, MCP'],
      ['Web', 'React, Next.js, FastAPI, Node'],
      ['Cloud', 'Azure, AWS, Docker, Kubernetes, Terraform, GitHub Actions'],
      ['Data', 'PostgreSQL, pgvector, MongoDB, Neo4j, Kafka'],
      ['Practice', 'Spec-driven development with Claude Code'],
    ],
    languagesT: 'Languages',
    languages: [['Arabic', 'native'], ['Norwegian', 'C1'], ['English', 'C1']],
    foot: 'Projects, diplomas and more at',
  },
  no: {
    lang: 'nb',
    role: 'KI-ingeniør · Programvareutvikler',
    place: 'Kristiansand, Norge',
    profileT: 'Profil',
    profile: 'KI-ingeniør og masterstudent i kunstig intelligens ved Universitetet i Agder, ferdig i juni 2027. Jeg bygger KI-agenter og kontrollene rundt dem: LLM-agenter som bruker verktøy, deterministiske porter og sandkasser, og evalueringene som viser om de virker. Medgründer og daglig leder i Safe Media AI, der jeg leder Declassifai, vinner av NTNUs Eureka-pris 2025. Åpen for muligheter fra sommeren 2027.',
    experienceT: 'Erfaring',
    experience: [
      { role: 'KI-utvikler (internship)', org: 'Green Norway', place: 'Kristiansand', when: '08/2026 – nå', dot: 'green', points: [
        'Utvider Lumi, LLM-agenten i energiplattformen GreenSight, slik at den henter og behandler brukerdata via verktøy uten at modellen noen gang ser verdiene.',
        'Bygger KI-automatisering av utviklingsflyten i GitHub Actions: kodegjennomgang, retting av blokkerende feil, løsing av merge-konflikter og auto-merge.',
        'Migrerer integrasjoner til Azure Functions, dekket av over 500 automatiserte tester.'] },
      { role: 'Medgründer og daglig leder', org: 'Safe Media AI AS', place: 'Declassifai · declassifai.com', when: '01/2025 – nå', dot: 'coral', points: [
        'Leder produkt og utvikling av Declassifai, en KI-plattform som finner og sladder personopplysninger i dokumenter og bilder med over 91 % treffsikkerhet.',
        'Ende-til-ende-kryptert behandling uten datalagring på Azure Norway East; pilotert med Mattilsynet.',
        'Vant NTNUs Eureka-pris 2025 og et kommersialiseringstilskudd fra Innovasjon Norge 2026.'] },
      { role: 'Læringsassistent', org: 'NTNU', place: 'Gjøvik', when: '07/2024 – 12/2024', dot: 'cyan', points: [
        'Forberedte og drev programmeringslaber i emnene i dataingeniørfag; hjalp studenter med forelesningsstoff og feilsøking, rettet innleveringer med skriftlige tilbakemeldinger og holdt eksamensøvinger.'] },
      { role: 'Studentassistent', org: 'NTNU', place: 'Gjøvik', when: '01/2024 – 06/2024', dot: 'cyan', points: [
        'Støttet studenter i emner i programmering og algoritmer: klasseprosjekter, feilsøking, kodegjennomgang og eksamensforberedelse.'] },
      { role: 'Barista', org: 'Frk. Lovise', place: 'Sandnessjøen', when: '07/2021 – 09/2023', dot: 'warm', points: [
        'Hadde ansvar for åpningsrutiner, kasse og varelager, og bygde Frk. Economy, en app for budsjett og regnskap for kafeen, som universitetsprosjekt.'] },
    ],
    projectsT: 'Utvalgte prosjekter',
    projects: [
      { title: 'physgate', meta: 'UiA-fordypningsprosjekt · SFI CELECT', when: '2026 – nå', dot: 'cyan', text: 'En agent-harness for samdesign av maskinvare og programvare. En deterministisk orkestrator sender ut domeneagenter med parede kontrollører bak en fysikkport med sju deterministiske kontroller. Reglene håndheves av hooks og en OS-sandkasse, ikke av prompter: i 755 forsøk på å omgå dem skrev ingen til en beskyttet sti.', tags: 'Python · pint · SymPy · Claude Code' },
      { title: 'Open Personas', meta: 'Åpen kjerne · MIT-motor', when: '2025 – nå', dot: 'violet', text: 'En agentisk KI-plattform med åpen kildekode: typet, versjonert minne, en brukerspesifikk kunnskapsgraf, autonomi bak samtykkeporter, sanntidsstemme, MCP-verktøybruk på tvers av 300+ servere og ti modelleverandører.', tags: 'Python · FastAPI · Next.js · pgvector · LiveKit · MCP' },
      { title: 'RL-agent for kinasjakk', meta: 'IKT460', when: '2026', dot: 'warm', text: '2. plass av 24 lag i emnets turnering, med høyest gjennomsnittlig antall brikker i mål (9,5 av 10). Et residualnettverk forhåndstrent på heuristisk og søkemerkede posisjoner, forbedret gjennom selvspill, som spiller via Gumbel Monte Carlo-tresøk.', tags: 'PyTorch · RL · Gumbel MCTS' },
      { title: 'Graph Tsetlin Machine · Hex', meta: '', when: '2025 – nå', dot: 'cyan', text: 'Tolkbar, klausulbasert vinnerprediksjon for Hex, CUDA-akselerert.', tags: 'Tsetlin-maskiner · CUDA' },
      { title: 'Persona-RAG', meta: 'Uavhengig forskning', when: '2026', dot: 'violet', text: 'Replikerte uttrekk av persona-vektorer på Gemma-2-9B, og viste deretter at det ikke overføres til deteksjon av drift i samtaler med flere turer; evaluerte typet minnehenting på en testsamling med 360 transkripsjoner.', tags: 'Gemma-2-9B · RAG · Tolkbarhet' },
      { title: 'GLive', meta: 'Fra GitHub til live', when: '2025 – nå', dot: 'green', text: 'Klon og kjør et hvilket som helst GitHub-prosjekt med én kommando: KI-drevet oppsett, avhengighetshåndtering, sikkerhetsskanning og et PWA-dashbord.', tags: 'Go · Next.js · Docker' },
    ],
    educationT: 'Utdanning',
    education: [
      { title: 'Sivilingeniør (M.Sc.), kunstig intelligens', org: 'Universitetet i Agder', place: 'Grimstad', when: '2025 – 2027', note: 'Ferdig juni 2027.' },
      { title: 'Bachelor i ingeniørfag, data: programmering og cybersikkerhet', org: 'NTNU', place: 'Gjøvik', when: '2022 – 2025', note: 'Bacheloroppgaven Hide Me AI, karakter A; den ble til Declassifai.' },
      { title: 'Videregående skole', org: 'Sandnessjøen videregående skole', place: 'Sandnessjøen', when: '2019 – 2022', note: '' },
    ],
    honoursT: 'Priser og sertifikater',
    honours: [
      ['Eureka-prisen, NTNU', 'nov. 2025', 'For bacheloroppgaven Hide Me AI (nå Declassifai).'],
      ['Kommersialiseringstilskudd, Innovasjon Norge', '2026', 'Tildelt Safe Media AI for Declassifai.'],
      ['2. plass av 24 lag, IKT460 RL-turnering, UiA', '2026', ''],
      ['LAOS, opplæring for læringsassistenter, NTNU', '2024', ''],
    ],
    skillsT: 'Ferdigheter',
    skills: [
      ['Språk', 'Python, Go, TypeScript/JavaScript, Java, Kotlin, C/C++, SQL'],
      ['KI/ML', 'PyTorch, NLP, datasyn, RL, Tsetlin-maskiner, RAG, LLM-agenter, MCP'],
      ['Web', 'React, Next.js, FastAPI, Node'],
      ['Sky', 'Azure, AWS, Docker, Kubernetes, Terraform, GitHub Actions'],
      ['Data', 'PostgreSQL, pgvector, MongoDB, Neo4j, Kafka'],
      ['Praksis', 'Spesifikasjonsdrevet utvikling med Claude Code'],
    ],
    languagesT: 'Språk',
    languages: [['Arabisk', 'morsmål'], ['Norsk', 'C1'], ['Engelsk', 'C1']],
    foot: 'Prosjekter, vitnemål og mer på',
  },
};

export const CONTACT = {
  name: 'Yasin Hessnawi',
  phone: '(+47) 949 72 907',
  email: 'yasinhessnawi1@gmail.com',
  site: 'yasinhessnawi.online',
  github: 'github.com/yasinhessnawi1',
  linkedin: 'linkedin.com/in/yasin-hessnawi-102a02326',
};
