export const navigationItems = [
  { href: "/", label: "Overview" },
  { href: "/submit", label: "Predict PPI" },
  { href: "/human-covid-ppi", label: "SARS-CoV-2 Atlas" },
  { href: "/datasets", label: "Models & Data" },
  { href: "/about", label: "About" },
  { href: "/help", label: "Manual" },
];

export const manuscriptCitation = {
  authors: "Kaundal R, Loaiza CD, Duhan N, Flann N.",
  title:
    "deepHPI: a comprehensive deep learning platform for accurate prediction and visualization of host–pathogen protein–protein interactions.",
  journal: "Briefings in Bioinformatics. 2022;23(3):bbac125.",
  doi: "10.1093/bib/bbac125",
  pmid: "35511057",
  doiUrl: "https://doi.org/10.1093/bib/bbac125",
  pubmedUrl: "https://pubmed.ncbi.nlm.nih.gov/35511057/",
  bibtex: `@article{kaundal2022deephpi,
  author  = {Kaundal, Rakesh and Loaiza, Cristian D and Duhan, Naveen and Flann, Nicholas},
  title   = {deepHPI: a comprehensive deep learning platform for accurate prediction and visualization of host--pathogen protein--protein interactions},
  journal = {Briefings in Bioinformatics},
  year    = {2022},
  volume  = {23},
  number  = {3},
  pages   = {bbac125},
  doi     = {10.1093/bib/bbac125}
}`,
};

export const serviceLimits = [
  { label: "Host sequences", value: "≤500", note: "FASTA records per job" },
  { label: "Pathogen sequences", value: "≤500", note: "FASTA records per job" },
  { label: "Candidate pairs", value: "≤10,000", note: "Cartesian screen or pairwise list" },
  { label: "Combined input", value: "2,000,000", note: "maximum total characters" },
  { label: "Sequence length", value: "30–50,000", note: "standard AAs (or translatable NT)" },
  { label: "Accession fetch", value: "≤100", note: "UniProtKB or NCBI Protein IDs" },
];

export const featureOptions = [
  {
    id: "best",
    label: "Sensitive",
    short: "Best",
    checkpointPrefix: "Best_*.pth",
    note: "Multi-descriptor feature fusion (PAAC + CTDC/CTDT or PAAC + Conjoint Triad + Moreau–Broto) for maximum interaction recall.",
  },
  {
    id: "fast",
    label: "Faster",
    short: "Fast",
    checkpointPrefix: "Fast_*.pth",
    note: "Streamlined single-descriptor profile (APAAC or Conjoint Triad) for rapid exploratory screening of larger cohorts.",
  },
];

export const modelOptions = [
  {
    id: "PP",
    label: "Plant–Pathogen",
    tag: "PP",
    sensitiveDim: "252-d (PAAC + CTDC + CTDT)",
    fastDim: "152-d (APAAC)",
    hosts: "Crop & model plants (Arabidopsis, Citrus, rice, tomato, etc.)",
    pathogens: "Phytopathogenic bacteria, fungi & oomycetes",
    note: "Trained on experimentally curated plant–pathogen effector–target interactions.",
  },
  {
    id: "HBP",
    label: "Human–Bacteria",
    tag: "HBP",
    sensitiveDim: "1,230-d (PAAC + CTriad + Moreau–Broto)",
    fastDim: "686-d (Conjoint Triad)",
    hosts: "Homo sapiens proteome",
    pathogens: "Intracellular & extracellular bacterial pathogens",
    note: "Screens bacterial secreted virulence factors and effectors against human host proteins.",
  },
  {
    id: "HVP",
    label: "Human–Virus",
    tag: "HVP",
    sensitiveDim: "1,230-d (PAAC + CTriad + Moreau–Broto)",
    fastDim: "686-d (Conjoint Triad)",
    hosts: "Homo sapiens proteome",
    pathogens: "RNA & DNA human viruses (including coronaviruses)",
    note: "Identifies viral structural and non-structural protein interactions with human cellular hubs.",
  },
  {
    id: "AP",
    label: "Animal–Pathogen",
    tag: "AP",
    sensitiveDim: "1,230-d (PAAC + CTriad + Moreau–Broto)",
    fastDim: "686-d (Conjoint Triad)",
    hosts: "Vertebrate & livestock animal hosts",
    pathogens: "Zoonotic, veterinary & cross-species pathogens",
    note: "Broad animal host–pathogen interaction inference beyond human-restricted cohorts.",
  },
];

export const aboutParagraphs = [
  "Host–pathogen protein–protein interactions (HP-PPIs) govern pathogen attachment, effector translocation, immune evasion, and host transcriptional reprogramming across plant, human, and veterinary disease systems. DeepHPI provides a unified sequence-based convolutional deep learning platform that moves directly from dual FASTA inputs to ranked interaction probabilities, SwissProt/Gene Ontology functional context, and interactive bipartite network exploration.",
  "Rather than relying on structural templates or interolog availability alone, DeepHPI encodes physicochemical, composition-transition-distribution, autocorrelation, and conjoint-triad sequence descriptors for each candidate host–pathogen pair and evaluates the concatenated 1D feature tensor through system-specific convolutional neural networks (1D-CNNs) published in Briefings in Bioinformatics (2022).",
  "Every submitted job runs inside an isolated private workspace protected by a browser-scoped cryptographic token. Returned positive pairs (P ≥ 0.50) are annotated against curated SwissProt references via DIAMOND homology search and linked directly to a multi-layout Cytoscape interactome viewer with high-resolution PNG, TSV, and JSON export.",
];

export const datasetParagraphs = [
  "DeepHPI provides four dedicated biological model families—Plant–Pathogen (PP), Human–Bacteria (HBP), Human–Virus (HVP), and Animal–Pathogen (AP)—constructed from experimentally validated host–pathogen interaction repositories including HPIDB, IntAct, Mentha, BioGRID, Mint, VirHostNet, and String curated records.",
  "Positive interaction benchmarks were partitioned strictly by biological kingdom system and filtered to remove redundant or low-quality entries. Non-interacting reference pairs were sampled across subcellularly separated and non-co-occurring host–pathogen protein pairs to reflect realistic screening specificity.",
  "Alongside on-demand sequence prediction, DeepHPI ships an interactive 27-protein SARS-CoV-2 × Human interactome atlas covering structural (Spike, E, M, N), non-structural (nsp1–nsp16), and accessory (ORF3a–ORF10) viral proteins with one-click TSV download and live Cytoscape network visualization.",
];

export const covidProteins = [
  "SARS-CoV-2_spike",
  "SARS-CoV-2_N",
  "SARS-CoV-2_M",
  "SARS-CoV-2_E",
  "SARS-CoV-2_nsp1",
  "SARS-CoV-2_nsp2",
  "SARS-CoV-2_nsp3",
  "SARS-CoV-2_nsp4",
  "SARS-CoV-2_nsp5",
  "SARS-CoV-2_nsp6",
  "SARS-CoV-2_nsp7",
  "SARS-CoV-2_nsp8",
  "SARS-CoV-2_nsp9",
  "SARS-CoV-2_nsp10",
  "SARS-CoV-2_nsp13",
  "SARS-CoV-2_nsp14",
  "SARS-CoV-2_nsp15",
  "SARS-CoV-2_nsp16",
  "SARS-CoV-2_ORF3a",
  "SARS-CoV-2_ORF3b",
  "SARS-CoV-2_ORF6",
  "SARS-CoV-2_ORF7a",
  "SARS-CoV-2_ORF7b",
  "SARS-CoV-2_ORF8",
  "SARS-CoV-2_ORF9b",
  "SARS-CoV-2_ORF9c",
  "SARS-CoV-2_ORF10",
];

export const demoByModel = {
  PP: {
    summary: "2 Citrus clementina host proteins × 2 Pseudomonas syringae type III effectors (HopO1-1, HopF3)",
    host: `>Ciclev10002055m
MASNNQPPQKQDTQPGKEHVMNPIPQFTSPDYTPSNKLRGMVALVTGGDSGIGRAVCHCFAQEGATVAFTYVKPQEDKDAKETLEMLRKAKTPDAKDPMAISADLGFDENCKRVVDEVVNAYGKIDILVNNAAEQYECGSVEDIDESRLERVFRTNIFSYFFMARHALKHMKAGSSIINTTSVNAYKGNAKLLDYTSTKGAIVAFTRGLALQQVERGIRVNGVAPGPIWTPLIPASFTEEETAQFGNQVPMKRAGQPIEVAPCFVFLACNHCSSYITGQVLHPNGGTIVNG
>Ciclev10008405m
MQINEALGEVSFRLELTTPACPIKDMFEQRANEVVLAIPWVNKVNVTMSAQPARPIFAEQLPEGLQKISNIVAVSSCKGGVGKSTVAVNLAYTLAGMGARVGIFDADVYGPSLPTMVSPENRLLEMNPEKRTIIPTEYLGVKLVSFGFSGQGRAIMRGPMVSGVINQLLTTTEWGELDYLVIDMPPGTGDIQLTLCQVVPLTAAVIVTTPQKLAFIDVAKGVRMFSKLKVPCIAVVENMCHFDADGKRYYPFGRGSGSQVVQQFGIPHLFDLPIRPTLSASGDSGMPEVAADPCGEVANTFQDLGVCVVQQCAKIRQQVSTAVIYDKSIKAIKVKVPQSDEEFFLHPATVRRNDRSAQSVDEWTGDQKLQYTDVPEDIEPEEIRPMGNYAVSITWPDGFSQIAPYDQLQTMERLVDVPQPTPV`,
    pathogen: `>HopO1-1_Pto_DC3000
MGNICGTSGSNHVYSPPISPQHASGSSTPVPSASGTMLSLSHEQILSQNYASNIKGKYRTNPRKGPSPRLSDTLMKQALSSVITQEKKRLKSQPKSIAQDIQPPNSMIKNALDEKDSHPFGDCFSDDEFLAIHLYTSCLYRPINHHLRYAPKNDVAPVVEAMNSGLAKLAQYPDYQVSGQLHRGIKQKMDDGEVMSRFKPGNTYRDDAFMSTSTRMDVTEEFTSDVTLHLQSSSAVNIGPFSKNPYEDEALIPPLTPFKVTGLHKQDDRWHVHLNEIAESSDE
>HopF3_Pph_Race6
MGICASSSRNQYSPAVSNTCSPQHVASHGNLASSGGNRITSVDQLNSTERKRFLERQDPMRMFNFKKDTPVYRTMSPEFLVDGRVSGNPISRTWVRDHESLRPNPNGGFPEGTSNAYWPVIREARDLGPSLNVMTGGPSYSRDGDINVRMRLGDFIDRGGKVYLDNSAAGGDRQKTIPLVITLPEGQSVPAEKIVSAS`,
  },
  HBP: {
    summary: "2 Homo sapiens signaling proteins × 2 bacterial pathogen proteins",
    host: `>NP_006248.1
MSPFLRIGLSNFDCGSCQSCQGEAVNPYCAVLVKEYVESENGQMYIQKKPTMYPPWDSTFDAHINKGRVMQIIVKGK
>O43292
MGLLSDPVRRRALARLVLRLNAPLCVLSYVAGIAWFLALVFPPLTQRTYMSENAMGSTMVEEQFAGGDRARAFARDFA`,
    pathogen: `>NP_705926.1
PQVTLWQRPLVTIKIGGQLKEALLDTGADDTVLEEMSLPGRWKPKMIGGIGGFIKVRQYDQILIEICGHKAIGTVLVG
>NP_579876.2
GARASVLSGGELDRWEKIRLRPGGKKKYKLKHIVWASRELERFAVNPGLLETSEGCRQILGQLQPSLQTGSEELRSLY`,
  },
  HVP: {
    summary: "2 Homo sapiens cellular targets (TP53, PSMD10-like) × 2 human viral proteins",
    host: `>P04637_demo
MEEPQSDPSVEPPLSQETFSDLWKLLPENNVLSPLPSQAMDDLMLSPDDIEQWFTEDPGPDEAPRMPEAAPPVAPAPAAPTPAAPAP
>Q9UNM6
MKDVPGFLQQSQNSGPGQPAVWHRLEELYTKKLWHQLTLQVLDFVQDPCFAQGDGLIKLYENFISEFEHRVNPLSLVE`,
    pathogen: `>P04578
MRVKEKYQHLWRWGWRWGTMLLGMLMICSATEKLWVTVYYGVPVWKEATTTLFCASDAKAYDTEVHNVWATHACVPTD
>P05780
SLLTEVETPIRNEWGCRCNDSSDPLVIAANIIGILHLILWILDRLFFKCIYRRFKYGLKRGPSTEGVPESMREEYRKE`,
  },
  AP: {
    summary: "2 vertebrate animal host proteins × 2 animal-associated pathogen proteins",
    host: `>XP_027313055.1
MARGKKIGYSARQELKELLQKLEKDKETDILKQIEVARRQAEADKPEADVEALKEANAELEKQKQEAQQAAADKAAEAGADKPE
>XP_005628645.2
MALWMRLLPLLALLALWGPGPGAGSLQPLALEGSLQKRGIVEQCCTSICSLYQLENYCNVTQGCQHFCLPGQESACVKHCR`,
    pathogen: `>WP_012345678.1
MKKIGMTRDDEIEKLAEAGADVVVVATGGGTIGLAIAKELGADVVVVNNAGITPQQAIEALKKAGADVVVVSSGPEAP
>YP_009987654.1
MSDPNRVRDLRDKIRKILENNKDTVEVLEKLGVEVVEGEEVEVVTDDVVEQLKSKYGVVVKDSDGTIRLVEGDKVEVV`,
  },
};
