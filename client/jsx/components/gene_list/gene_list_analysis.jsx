import React from 'react';
import createReactClass from 'create-react-class';
import PropTypes from 'prop-types';
import ExpressionHeatmap from './expression_heatmap.jsx';
import NetworkGraph from './network_graph.jsx';

const RESOLVE_URL = '/backend/gene_list/resolve';
const ENRICHMENT_URL = '/backend/gene_list/enrichment';
const ANNOTATIONS_URL = '/backend/gene_list/annotations';
const GO_TERMS_URL = '/backend/gene_list/go_terms';
const GO_TERM_GENES_URL = '/backend/gene_list/go_term_genes';
const PHENOTYPE_TERMS_URL = '/backend/gene_list/phenotype_terms';
const PHENOTYPE_GENES_URL = '/backend/gene_list/phenotype_genes';
const CATEGORY_TERMS_URL = '/backend/gene_list/category_terms';
const CATEGORY_TERM_GENES_URL = '/backend/gene_list/category_term_genes';
// set by the "Analyze" gene list page before navigating here
const LOCAL_STORAGE_KEY = 'geneListAnalysis';
// Links from the results open in one shared tab so the analysis on this page is kept
const LINK_TARGET = 'sgd_gene_list_link';

const CATEGORIES = [
  { key: 'regulator', label: 'Transcriptional regulators', checked: true },
  { key: 'phenotype', label: 'Phenotypes', checked: true },
  { key: 'complex', label: 'Complexes', checked: true },
  { key: 'pathway', label: 'Pathways', checked: true },
  { key: 'domain', label: 'Protein domains (InterPro)', checked: true },
  { key: 'disease', label: 'Human diseases', checked: true },
  { key: 'go_process', label: 'GO biological process', checked: false },
  { key: 'go_function', label: 'GO molecular function', checked: false },
  { key: 'go_component', label: 'GO cellular component', checked: false },
];

const FDR_OPTIONS = ['0.01', '0.05', '0.1', '0.25'];

// where the gene list comes from, one tab each
const LIST_SOURCES = [
  { key: 'paste', label: 'Paste genes' },
  { key: 'go', label: 'GO term' },
  { key: 'goslim', label: 'GO slim' },
  { key: 'phenotype', label: 'Phenotype' },
  { key: 'chemical', label: 'Chemical' },
  { key: 'disease', label: 'Human disease' },
  { key: 'pathway', label: 'Pathway' },
  { key: 'complex', label: 'Complex' },
  { key: 'regulator', label: 'Regulator targets' },
  { key: 'domain', label: 'Protein domain' },
  { key: 'paper', label: 'Paper' },
  { key: 'coexpression', label: 'Co-expressed genes' },
];
// the list sources grouped into rows for the "Make the list from" picker
const SOURCE_GROUPS = [
  { label: 'Genes', keys: ['paste'] },
  { label: 'Annotations', keys: ['go', 'goslim', 'phenotype', 'chemical', 'disease'] },
  { label: 'Biology', keys: ['pathway', 'complex', 'regulator', 'domain'] },
  { label: 'More', keys: ['paper', 'coexpression'] },
];
const SOURCE_LABEL = {};
LIST_SOURCES.forEach((source) => {
  SOURCE_LABEL[source.key] = source.label;
});
// pill buttons; scoped under .gla-sources and specific enough to override Foundation's button styles
const SOURCE_PICKER_CSS = `
.gla-sources { border: 1px solid #e3e3e3; border-radius: 6px; background: #fafafa; padding: 0.4rem 0.75rem; }
.gla-sources .gla-source-row { display: flex; align-items: center; padding: 0.15rem 0; }
.gla-sources .gla-source-row + .gla-source-row { border-top: 1px solid #eee; }
.gla-sources .gla-source-group { flex: none; width: 6.6rem; font-size: 0.68rem; font-weight: bold;
  text-transform: uppercase; letter-spacing: 0.03em; color: #8a8a8a; }
.gla-sources .gla-source-chips { flex: 1; min-width: 0; }
.gla-sources button.gla-chip { margin: 0.2rem 0.3rem 0.2rem 0; padding: 0.2rem 0.65rem; border: 1px solid #c9d3df;
  border-radius: 999px; background: #fff; color: #3d5a80; font-family: inherit; font-size: 0.75rem; font-weight: normal;
  line-height: 1.4; box-shadow: none; transition: background 0.15s, border-color 0.15s; }
.gla-sources button.gla-chip:hover, .gla-sources button.gla-chip:focus { border-color: #6787ab; background: #eef2f7;
  color: #3d5a80; }
.gla-sources button.gla-chip.active, .gla-sources button.gla-chip.active:hover { border-color: #6787ab;
  background: #6787ab; color: #fff; }
`;

// the list sources that pick a term of an annotation category
const TERM_CATEGORIES = {
  disease: {
    label: 'Human disease',
    help: 'Disease Ontology term name or DOID',
    placeholder: 'e.g. mitochondrial myopathy or DOID:699',
    relation: 'associated with',
  },
  regulator: {
    label: 'Transcriptional regulator (its targets)',
    help: 'regulator gene name',
    placeholder: 'e.g. GCN4',
    relation: 'regulated by',
  },
  complex: {
    label: 'Macromolecular complex (its subunits)',
    help: 'complex name',
    placeholder: 'e.g. 26S proteasome',
    relation: 'in the complex',
  },
  pathway: {
    label: 'Pathway (YeastPathways)',
    help: 'pathway name',
    placeholder: 'e.g. trehalose biosynthesis',
    relation: 'in the pathway',
  },
  domain: {
    label: 'Protein domain (InterPro)',
    help: 'InterPro entry name or ID',
    placeholder: 'e.g. Leucine-rich repeat or IPR001611',
    relation: 'with the protein domain',
  },
  goslim: {
    label: 'GO slim term (Yeast GO-Slim)',
    help: 'broad GO categories; number of genes in parentheses',
    relation: 'annotated to the GO slim term',
  },
  chemical: {
    label: 'Chemical',
    help: 'name, synonym or ChEBI ID',
    placeholder: 'e.g. rapamycin, caffeine or CHEBI:9168',
    relation: 'with a mutant phenotype observed under',
  },
  paper: {
    label: 'Paper',
    help: 'PMID, SGDID, or author / words from the citation',
    placeholder: 'e.g. 12140549 or Giaever',
    relation: 'linked by the Literature Guide to',
  },
  coexpression: {
    label: 'Gene',
    help: 'gene or systematic name',
    placeholder: 'e.g. HSP12',
    relation: 'co-expressed with',
  },
};
const LITERATURE_TOPICS = ['Primary Literature', 'Additional Literature', 'Reviews', 'Omics'];
const COEXPRESSION_TOP = ['10', '25', '50', '100'];
// the backend's limit on list size (MAX_INPUT_IDENTIFIERS)
const MAX_LIST_GENES = 5000;

// columns of the annotation tables that hold yeast genes (the genes the
// "Analyze" button of a preview uses)
const GENE_COLUMNS = [
  'Systematic Name',
  'Feature Name',
  'Feature Name (Bait)',
  'Feature Name (Hit)',
  'Regulator Systematic Name',
  'Target Systematic Name',
  'ORF',
  'Feature',
];

const GO_ANNOTATION_TYPES = ['manually curated', 'high-throughput', 'computational'];
const GOID_PATTERN = /^GO:?\d{7}$/i;

// phenotype qualifier choices: '' = any except "normal" (no phenotype observed)
const ANY_QUALIFIER = '__any__';

const ANNOTATION_TYPES = [
  { key: 'gene_info', label: 'Gene information', help: 'names, feature type, coordinates, description' },
  { key: 'go', label: 'GO annotations', help: 'all GO annotations with evidence and references' },
  { key: 'phenotype', label: 'Phenotypes', help: 'same columns as phenotype_data.tab' },
  { key: 'interaction', label: 'Interactions', help: 'same columns as interaction_data.tab' },
  { key: 'regulation', label: 'Regulation', help: 'list genes as regulator or target' },
  { key: 'disease', label: 'Human disease', help: 'Disease Ontology annotations' },
  { key: 'ptm', label: 'Post-translational modifications', help: 'modification sites' },
  { key: 'protein_properties', label: 'Protein properties', help: 'MW, pI, CAI, GRAVY, composition…' },
  { key: 'protein_abundance', label: 'Protein abundance', help: 'molecules/cell by condition' },
  { key: 'complex', label: 'Complexes', help: 'Complex Portal membership' },
  { key: 'pathway', label: 'Pathways', help: 'YeastPathways' },
  { key: 'homolog', label: 'Homologs', help: 'human, model organisms and fungi' },
  { key: 'literature', label: 'Literature', help: 'Literature Guide papers by topic' },
];

const ALLIANCE_SPECIES = [
  'Homo sapiens',
  'Mus musculus',
  'Rattus norvegicus',
  'Danio rerio',
  'Drosophila melanogaster',
  'Caenorhabditis elegans',
  'Xenopus tropicalis',
];

const HOMOLOG_FILTERS = {
  all: { label: 'All species', species: null },
  human: { label: 'Human only', species: ['Homo sapiens'] },
  alliance: { label: 'Human and model organisms (Alliance)', species: ALLIANCE_SPECIES },
};

const EXAMPLE_LIST =
  'GAL1 GAL7 GAL10 GAL2 GAL3 GAL80 MEL1 PGM2\n' +
  'MET3 MET14 MET16 MET10 MET5 MET17 SAM1 SAM2 MUP1 SUL1 SUL2\n' +
  'PRE1 PRE2 PRE3 PRE4 PUP1 PUP2 PUP3 SCL1 PRE5 PRE6 PRE7 PRE8 PRE9 PRE10';

const STATUS_LABEL = {
  matched: 'success',
  ambiguous: 'warning',
  retired: 'alert',
  not_found: 'alert',
};

function postJson(url, body) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then((response) => {
    if (!response.ok) {
      throw new Error('Server returned ' + response.status);
    }
    return response.json();
  });
}

function getJson(url, params) {
  const query = Object.keys(params || {})
    .map((key) => {
      const values = Array.isArray(params[key]) ? params[key] : [params[key]];
      return values.map((v) => encodeURIComponent(key) + '=' + encodeURIComponent(v)).join('&');
    })
    .filter((part) => part)
    .join('&');
  return fetch(query ? url + '?' + query : url).then((response) => {
    if (!response.ok) {
      throw new Error('Server returned ' + response.status);
    }
    return response.json().then((data) => {
      if (data && data.error) throw new Error(data.error);
      return data;
    });
  });
}

function downloadTsv(filename, header, rows) {
  const clean = (v) => (v === null || v === undefined ? '' : String(v).replace(/[\t\n]/g, ' '));
  const text = [header].concat(rows).map((r) => r.map(clean).join('\t')).join('\n') + '\n';
  const blob = new Blob([text], { type: 'text/tab-separated-values' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function formatP(value) {
  if (value === null || value === undefined) return '';
  return value < 0.001 ? value.toExponential(2) : value.toFixed(4);
}

function shorten(text, n) {
  return text.length > n ? text.slice(0, n) + '…' : text;
}

function locusName(locus) {
  return locus.gene_name ? locus.gene_name + ' (' + locus.systematic_name + ')' : locus.systematic_name;
}

const GeneListAnalysis = createReactClass({
  displayName: 'GeneListAnalysis',

  propTypes: {
    history: PropTypes.any,
  },

  getInitialState() {
    let categories = {};
    CATEGORIES.forEach((c) => {
      categories[c.key] = c.checked;
    });
    return {
      genes: '',
      background: '',
      showBackground: false,
      categories: categories,
      fdr: '0.05',
      isPending: false,
      error: null,
      resolution: null,
      ambiguousChoices: {},
      showAllResolution: false,
      enrichment: null,
      expanded: {},
      annotationTypes: { gene_info: true, go: true, phenotype: true },
      interactionScope: 'any',
      homologFilter: 'all',
      annotations: {},
      previewType: null,
      showExpression: false,
      showNetwork: false,
      networkHighlight: null,
      networkGeneIds: null,
      listSource: 'paste',
      sourceNote: null,
      termPending: false,
      goQuery: '',
      goTerm: null,
      goSuggestions: [],
      goDescendants: true,
      goTypes: { 'manually curated': true, 'high-throughput': true, computational: true },
      phenotypeTerms: null,
      phenotypeQualifiers: [],
      phenotypeTerm: '',
      phenotypeDescendants: true,
      phenotypeQualifier: '',
      termQuery: '',
      termChoice: null,
      termSuggestions: [],
      termDescendants: true,
      termTopic: '',
      termTop: '25',
      goslimTerms: null,
    };
  },

  componentWillUnmount() {
    clearTimeout(this.goSuggestTimer);
    clearTimeout(this.termSuggestTimer);
  },

  componentDidMount() {
    let stored = null;
    try {
      stored = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      window.localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch (e) {
      stored = null;
    }
    if (stored) {
      this.setState({ genes: stored.trim().split(/\s+/).join('\n') });
      return;
    }
    // Links such as /gene-list-analysis?go=GO:0005991 or ?phenotype=APO:0000199
    // (optional &descendants=0, &qualifier=decreased) build and analyze the list
    const params = new URLSearchParams(window.location.search);
    const descendants = params.get('descendants') !== '0';
    if (params.get('go')) {
      this.setState({ listSource: 'go', goQuery: params.get('go'), goDescendants: descendants }, () =>
        this.loadGoTermGenes()
      );
    } else if (params.get('phenotype')) {
      this.setState(
        {
          listSource: 'phenotype',
          phenotypeTerm: params.get('phenotype'),
          phenotypeDescendants: descendants,
          phenotypeQualifier: params.get('qualifier') || '',
        },
        () => {
          this.loadPhenotypeTerms();
          this.loadPhenotypeGenes();
        }
      );
    } else {
      // ?disease=DOID:699, ?regulator=GCN4, ?chemical=rapamycin, ?paper=12140549&topic=...,
      // ?coexpression=HSP12&top=10, ?goslim=GO:0007005, ...
      const category = Object.keys(TERM_CATEGORIES).find((key) => params.get(key));
      if (category) {
        this.setState(
          {
            listSource: category,
            termQuery: params.get(category),
            termDescendants: descendants,
            termTopic: params.get('topic') || '',
            termTop: params.get('top') || '25',
          },
          () => {
            if (category === 'goslim') this.loadGoslimTerms();
            this.loadCategoryTermGenes();
          }
        );
      }
    }
  },

  selectedCategories() {
    return CATEGORIES.filter((c) => this.state.categories[c.key]).map((c) => c.key);
  },

  resolvedIds() {
    let ids = this.state.resolution ? this.state.resolution.resolved_ids.slice() : [];
    Object.keys(this.state.ambiguousChoices).forEach((input) => {
      const id = parseInt(this.state.ambiguousChoices[input]);
      if (id && ids.indexOf(id) < 0) ids.push(id);
    });
    return ids;
  },

  handleSubmit(e) {
    e.preventDefault();
    if (this.state.listSource === 'go') {
      this.loadGoTermGenes();
    } else if (this.state.listSource === 'phenotype') {
      this.loadPhenotypeGenes();
    } else if (this.isTermSource(this.state.listSource)) {
      this.loadCategoryTermGenes();
    } else {
      this.analyze();
    }
  },

  analyze() {
    if (!this.state.genes.trim()) {
      this.setState({ error: 'Please enter at least one gene.' });
      return;
    }
    this.setState({
      isPending: true,
      error: null,
      resolution: null,
      enrichment: null,
      ambiguousChoices: {},
      expanded: {},
      annotations: {},
      previewType: null,
      showExpression: false,
      showNetwork: false,
      networkHighlight: null,
      networkGeneIds: null,
    });
    postJson(RESOLVE_URL, { identifiers: this.state.genes })
      .then((resolution) => {
        if (resolution.error) throw new Error(resolution.error);
        this.setState({ resolution: resolution }, () => this.runEnrichment());
      })
      .catch((err) => this.setState({ isPending: false, error: err.message }));
  },

  runEnrichment() {
    const ids = this.resolvedIds();
    if (!ids.length) {
      this.setState({ isPending: false, error: 'None of the genes could be matched to an SGD locus.' });
      return;
    }
    if (!this.selectedCategories().length) {
      // ID mapping / annotation download only
      this.setState({ isPending: false, enrichment: null });
      return;
    }
    let body = {
      bioent_ids: ids,
      categories: this.selectedCategories(),
      fdr_cutoff: parseFloat(this.state.fdr),
    };
    if (this.state.showBackground && this.state.background.trim()) {
      body.background_genes = this.state.background;
    }
    this.setState({ isPending: true, error: null });
    postJson(ENRICHMENT_URL, body)
      .then((enrichment) => {
        if (enrichment.error) throw new Error(enrichment.error);
        this.setState({ isPending: false, enrichment: enrichment });
      })
      .catch((err) => this.setState({ isPending: false, error: err.message }));
  },

  handleReset(e) {
    e.preventDefault();
    const phenotypeTerms = this.state.phenotypeTerms;
    const phenotypeQualifiers = this.state.phenotypeQualifiers;
    this.setState(Object.assign(this.getInitialState(), { phenotypeTerms, phenotypeQualifiers }));
  },

  setListSource(key) {
    this.setState({ listSource: key, error: null, termQuery: '', termChoice: null, termSuggestions: [] });
    if (key === 'phenotype') this.loadPhenotypeTerms();
    if (key === 'goslim') this.loadGoslimTerms();
  },

  // sources that pick a term of an annotation category (TERM_CATEGORIES)
  isTermSource(key) {
    return !!TERM_CATEGORIES[key];
  },

  loadGoslimTerms() {
    if (this.state.goslimTerms || this.goslimTermsRequested) return;
    this.goslimTermsRequested = true;
    getJson(CATEGORY_TERMS_URL, { category: 'goslim', q: '' })
      .then((data) => this.setState({ goslimTerms: data.terms }))
      .catch((err) => {
        this.goslimTermsRequested = false;
        this.setState({ error: 'Loading GO slim terms failed: ' + err.message });
      });
  },

  // Put the term's genes in the gene list box (so the list can be edited and
  // re-run from the "Paste genes" tab) and analyze them
  useTermGenes(data, note) {
    if (!data.genes.length) {
      this.setState({ termPending: false, error: 'No genes are annotated to ' + note.label + note.scope + '.' });
      return;
    }
    this.setState(
      {
        termPending: false,
        genes: data.genes.map((g) => g.systematic_name).join('\n'),
        sourceNote: Object.assign({ count: data.genes.length, termCount: data.term_count }, note),
      },
      () => this.analyze()
    );
  },

  loadGoTermGenes() {
    const term = this.state.goTerm ? this.state.goTerm.id : this.state.goQuery.trim();
    const types = GO_ANNOTATION_TYPES.filter((t) => this.state.goTypes[t]);
    if (!term) {
      this.setState({ error: 'Please choose a GO term.' });
      return;
    }
    if (!types.length) {
      this.setState({ error: 'Please select at least one annotation type.' });
      return;
    }
    this.setState({ termPending: true, error: null, goSuggestions: [] });
    getJson(GO_TERM_GENES_URL, {
      term: term,
      include_descendants: this.state.goDescendants ? 1 : 0,
      annotation_type: types,
    })
      .then((data) => {
        this.setState({ goTerm: data.term, goQuery: data.term.display_name + ' (' + data.term.id + ')' });
        this.useTermGenes(data, {
          label: data.term.display_name + ' (' + data.term.id + ')',
          link: data.term.link,
          relation: 'annotated to',
          scope: data.include_descendants ? ' or its descendant terms' : '',
          detail:
            data.annotation_types.length < GO_ANNOTATION_TYPES.length
              ? data.annotation_types.join(', ') + ' annotations'
              : null,
        });
      })
      .catch((err) => this.setState({ termPending: false, error: err.message }));
  },

  handleGoQueryChange(value) {
    this.setState({ goQuery: value, goTerm: null });
    clearTimeout(this.goSuggestTimer);
    const query = value.trim();
    if (query.length < 3 || GOID_PATTERN.test(query)) {
      this.setState({ goSuggestions: [] });
      return;
    }
    this.goSuggestTimer = setTimeout(() => {
      getJson(GO_TERMS_URL, { q: query })
        .then((data) => {
          // ignore answers to an older query
          if (this.state.goQuery.trim() === query && !this.state.goTerm) {
            this.setState({ goSuggestions: data.terms });
          }
        })
        .catch(() => this.setState({ goSuggestions: [] }));
    }, 300);
  },

  selectGoTerm(term) {
    this.setState({ goTerm: term, goQuery: term.display_name + ' (' + term.id + ')', goSuggestions: [] });
  },

  toggleGoType(type) {
    let types = Object.assign({}, this.state.goTypes);
    types[type] = !types[type];
    this.setState({ goTypes: types });
  },

  loadPhenotypeTerms() {
    if (this.state.phenotypeTerms || this.phenotypeTermsRequested) return;
    this.phenotypeTermsRequested = true;
    getJson(PHENOTYPE_TERMS_URL)
      .then((data) => this.setState({ phenotypeTerms: data.terms, phenotypeQualifiers: data.qualifiers }))
      .catch((err) => {
        this.phenotypeTermsRequested = false;
        this.setState({ error: 'Loading phenotype terms failed: ' + err.message });
      });
  },

  loadPhenotypeGenes() {
    const term = this.state.phenotypeTerm;
    if (!term) {
      this.setState({ error: 'Please choose a phenotype.' });
      return;
    }
    const qualifier = this.state.phenotypeQualifier;
    let params = { term: term, include_descendants: this.state.phenotypeDescendants ? 1 : 0 };
    if (qualifier === ANY_QUALIFIER) {
      params.include_normal = 1;
    } else if (qualifier) {
      params.qualifier = qualifier;
    }
    this.setState({ termPending: true, error: null });
    getJson(PHENOTYPE_GENES_URL, params)
      .then((data) => {
        this.setState({ phenotypeTerm: data.term.id });
        this.useTermGenes(data, {
          label: data.term.display_name + ' (' + data.term.id + ')',
          link: data.term.link,
          relation: 'with the phenotype',
          scope: data.include_descendants ? ' or its descendant terms' : '',
          detail: data.qualifier
            ? 'qualifier "' + data.qualifier + '"'
            : data.include_normal
            ? 'including "normal" results'
            : 'excluding "normal" results',
        });
      })
      .catch((err) => this.setState({ termPending: false, error: err.message }));
  },

  termCategoryKey() {
    return this.state.listSource;
  },

  termLabel(term) {
    return term.display_name + (term.accession ? ' (' + term.accession + ')' : '');
  },

  handleTermQueryChange(value) {
    this.setState({ termQuery: value, termChoice: null });
    clearTimeout(this.termSuggestTimer);
    const query = value.trim();
    if (query.length < 2) {
      this.setState({ termSuggestions: [] });
      return;
    }
    const category = this.termCategoryKey();
    this.termSuggestTimer = setTimeout(() => {
      getJson(CATEGORY_TERMS_URL, { category: category, q: query })
        .then((data) => {
          // ignore answers to an older query or category
          if (this.state.termQuery.trim() === query && !this.state.termChoice && this.termCategoryKey() === category) {
            this.setState({ termSuggestions: data.terms });
          }
        })
        .catch(() => this.setState({ termSuggestions: [] }));
    }, 300);
  },

  selectTerm(term) {
    this.setState({ termChoice: term, termQuery: this.termLabel(term), termSuggestions: [] });
  },

  loadCategoryTermGenes() {
    const category = this.termCategoryKey();
    const term = this.state.termChoice ? this.state.termChoice.key : this.state.termQuery.trim();
    if (!term) {
      this.setState({ error: 'Please choose a ' + TERM_CATEGORIES[category].label.toLowerCase() + '.' });
      return;
    }
    let params = { category: category, term: term, include_descendants: this.state.termDescendants ? 1 : 0 };
    if (category === 'paper' && this.state.termTopic) params.topic = this.state.termTopic;
    if (category === 'coexpression') params.top = this.state.termTop;
    this.setState({ termPending: true, error: null, termSuggestions: [] });
    getJson(CATEGORY_TERM_GENES_URL, params)
      .then((data) => {
        this.setState({ termChoice: data.term, termQuery: this.termLabel(data.term) });
        let detail = null;
        if (data.topic) detail = data.topic + ' only';
        if (data.top) detail = 'the gene and its top ' + data.top + ' co-expressed genes';
        this.useTermGenes(data, {
          label: this.termLabel(data.term),
          link: data.term.link,
          relation: TERM_CATEGORIES[category].relation,
          scope: data.include_descendants ? ' or its descendant terms' : '',
          detail: detail,
        });
      })
      .catch((err) => this.setState({ termPending: false, error: err.message }));
  },

  // Analyze the yeast genes in an annotation table (e.g. the interaction
  // partners or the regulators/targets of the list genes) as a new list
  tableGenes(result) {
    const columns = result.columns.map((c, i) => (GENE_COLUMNS.indexOf(c) >= 0 ? i : -1)).filter((i) => i >= 0);
    let genes = [];
    let seen = {};
    result.rows.forEach((row) => {
      columns.forEach((i) => {
        const gene = row[i] ? String(row[i]).trim() : '';
        if (gene && !seen[gene]) {
          seen[gene] = true;
          genes.push(gene);
        }
      });
    });
    return genes;
  },

  analyzeTableGenes(result) {
    this.analyzeGenes(this.tableGenes(result), result.label + ' table of the previous list');
  },

  // Replace the list with these genes (from a table or the network) and analyze them
  analyzeGenes(genes, label) {
    if (!genes.length) return;
    this.setState(
      {
        listSource: 'paste',
        genes: genes.join('\n'),
        sourceNote: { count: genes.length, relation: 'in the', label: label },
      },
      () => {
        window.scrollTo(0, 0);
        this.analyze();
      }
    );
  },

  // whether any of the term's genes are drawn in the network (unconnected genes may be hidden)
  inNetwork(result) {
    const ids = this.state.networkGeneIds;
    return !!ids && result.genes.some((g) => ids.indexOf(g.id) !== -1);
  },

  highlightInNetwork(category, result) {
    this.setState({
      networkHighlight: {
        label: result.term.display_name + ' (' + category.label.toLowerCase() + ')',
        ids: result.genes.map((g) => g.id),
      },
    });
  },

  toggleCategory(key) {
    let categories = Object.assign({}, this.state.categories);
    categories[key] = !categories[key];
    this.setState({ categories: categories });
  },

  chooseAmbiguous(input, value) {
    let choices = Object.assign({}, this.state.ambiguousChoices);
    if (value) {
      choices[input] = value;
    } else {
      delete choices[input];
    }
    this.setState({ ambiguousChoices: choices });
  },

  toggleExpanded(key) {
    let expanded = Object.assign({}, this.state.expanded);
    expanded[key] = !expanded[key];
    this.setState({ expanded: expanded });
  },

  downloadResolution() {
    const rows = [];
    this.state.resolution.results.forEach((r) => {
      const loci = r.loci.length ? r.loci : [null];
      loci.forEach((l) => {
        rows.push([
          r.input,
          r.status,
          r.match_type,
          l ? l.systematic_name : '',
          l ? l.gene_name : '',
          l ? l.sgdid : '',
          l ? l.qualifier : '',
          r.also_alias_of.map((a) => a.display_name).join(','),
        ]);
      });
    });
    downloadTsv(
      'sgd_gene_list_resolution.tsv',
      ['input', 'status', 'match_type', 'systematic_name', 'gene_name', 'sgdid', 'qualifier', 'also_alias_of'],
      rows
    );
  },

  downloadCategory(category) {
    downloadTsv(
      'sgd_enrichment_' + category.category + '.tsv',
      ['term_id', 'term', 'genes_in_list', 'list_total', 'genes_in_background', 'background_total',
        'fold_enrichment', 'pvalue', 'fdr', 'genes'],
      category.results.map((r) => [
        r.term.id,
        r.term.display_name,
        r.list_count,
        r.list_total,
        r.background_count,
        r.background_total,
        r.fold_enrichment,
        r.pvalue,
        r.fdr,
        r.genes.map((g) => g.display_name).join(','),
      ])
    );
  },

  applyAmbiguousChoices() {
    this.runEnrichment();
    // refresh annotation tables that were built from the previous gene set
    if (Object.keys(this.state.annotations).length) this.fetchAnnotations();
  },

  toggleAnnotationType(key) {
    let types = Object.assign({}, this.state.annotationTypes);
    types[key] = !types[key];
    this.setState({ annotationTypes: types });
  },

  setAnnotation(key, value) {
    this.setState((state) => {
      let annotations = Object.assign({}, state.annotations);
      annotations[key] = value;
      return { annotations: annotations };
    });
  },

  fetchAnnotations() {
    const ids = this.resolvedIds();
    const types = ANNOTATION_TYPES.filter((t) => this.state.annotationTypes[t.key]).map((t) => t.key);
    if (!ids.length || !types.length) return;
    this.setState({ annotations: {}, previewType: null });
    // one request per data type, so each result appears as soon as it is ready
    types.forEach((key) => {
      this.setAnnotation(key, { pending: true });
      let body = { bioent_ids: ids, data_type: key };
      if (key === 'interaction') body.interaction_scope = this.state.interactionScope;
      if (key === 'homolog' && HOMOLOG_FILTERS[this.state.homologFilter].species) {
        body.homolog_species = HOMOLOG_FILTERS[this.state.homologFilter].species;
      }
      postJson(ANNOTATIONS_URL, body)
        .then((result) => {
          if (result.error) throw new Error(result.error);
          this.setAnnotation(key, result);
        })
        .catch((err) => this.setAnnotation(key, { error: err.message }));
    });
  },

  downloadAnnotation(result) {
    downloadTsv('sgd_gene_list_' + result.data_type + '.tsv', result.columns, result.rows);
  },

  downloadAllAnnotations() {
    const ready = ANNOTATION_TYPES.map((t) => this.state.annotations[t.key]).filter((r) => r && r.rows && r.rows.length);
    // stagger the downloads; browsers may ask once to allow multiple files
    ready.forEach((result, i) => setTimeout(() => this.downloadAnnotation(result), i * 400));
  },

  renderAnnotationPanel() {
    if (!this.state.resolution || !this.resolvedIds().length) return null;
    const annotations = this.state.annotations;
    const requested = ANNOTATION_TYPES.filter((t) => annotations[t.key]);
    const anyPending = requested.some((t) => annotations[t.key].pending);
    const anyReady = requested.some((t) => annotations[t.key].rows && annotations[t.key].rows.length);
    return (
      <div className="panel">
        <h3>Download annotations</h3>
        <p>
          Download SGD data for the {this.resolvedIds().length} matched genes. Columns follow the corresponding SGD
          download files where one exists.
        </p>
        <div className="row">
          {ANNOTATION_TYPES.map((t) => (
            <div key={t.key} className="large-4 medium-6 columns end">
              <input
                type="checkbox"
                id={'gla_ann_' + t.key}
                checked={!!this.state.annotationTypes[t.key]}
                onChange={() => this.toggleAnnotationType(t.key)}
              />
              <label htmlFor={'gla_ann_' + t.key}>
                {t.label} <small style={{ textTransform: 'none' }}>({t.help})</small>
              </label>
            </div>
          ))}
        </div>
        <div className="row">
          <div className="large-6 columns">
            <label>
              <b>Interactions</b>
              <select
                value={this.state.interactionScope}
                onChange={(e) => this.setState({ interactionScope: e.target.value })}
              >
                <option value="any">All interactions of the list genes</option>
                <option value="within">Only interactions between list genes</option>
              </select>
            </label>
          </div>
          <div className="large-6 columns">
            <label>
              <b>Homologs</b>
              <select
                value={this.state.homologFilter}
                onChange={(e) => this.setState({ homologFilter: e.target.value })}
              >
                {Object.keys(HOMOLOG_FILTERS).map((k) => (
                  <option key={k} value={k}>
                    {HOMOLOG_FILTERS[k].label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <div style={{ marginBottom: '1rem' }}>
          <button
            className="button small radius"
            style={{ marginBottom: 0, marginRight: '0.5rem' }}
            onClick={this.fetchAnnotations}
            disabled={anyPending}
          >
            {anyPending ? 'Retrieving…' : 'Get annotations'}
          </button>
          {anyReady ? (
            <button
              className="button small radius secondary"
              style={{ marginBottom: 0, border: '1px solid #bbb' }}
              onClick={this.downloadAllAnnotations}
            >
              Download all (TSV)
            </button>
          ) : null}
        </div>
        {requested.length ? (
          <table className="table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Data</th>
                <th>Rows</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {requested.map((t) => this.renderAnnotationRow(t, annotations[t.key]))}
            </tbody>
          </table>
        ) : null}
        {this.renderAnnotationPreview()}
      </div>
    );
  },

  renderAnnotationRow(type, result) {
    let rows = null;
    let actions = null;
    if (result.pending) {
      rows = 'retrieving…';
    } else if (result.error) {
      rows = <span className="label alert">{result.error}</span>;
    } else {
      rows = result.row_count.toLocaleString() + (result.truncated ? ' (truncated)' : '');
      if (result.row_count) {
        actions = (
          <span>
            <a onClick={() => this.downloadAnnotation(result)}>Download TSV</a>
            {' | '}
            <a onClick={() => this.setState({ previewType: this.state.previewType === type.key ? null : type.key })}>
              {this.state.previewType === type.key ? 'Hide preview' : 'Preview'}
            </a>
          </span>
        );
      }
    }
    return (
      <tr key={type.key}>
        <td>
          {type.label}
          {result.source_file ? <small> · {result.source_file} format</small> : null}
        </td>
        <td>{rows}</td>
        <td>{actions}</td>
      </tr>
    );
  },

  renderAnnotationPreview() {
    const result = this.state.previewType && this.state.annotations[this.state.previewType];
    if (!result || !result.rows) return null;
    const rows = result.rows.slice(0, 20);
    const genes = this.tableGenes(result);
    return (
      <div style={{ overflowX: 'auto' }}>
        <h4>
          {result.label} <small>first {rows.length} of {result.row_count.toLocaleString()} rows</small>
        </h4>
        <div style={{ marginBottom: '0.75rem' }}>
          <button
            className="button tiny radius"
            style={{ marginBottom: 0, marginRight: '0.5rem' }}
            onClick={() => this.downloadAnnotation(result)}
          >
            Download all {result.row_count.toLocaleString()} rows (TSV)
          </button>
          {genes.length ? (
            <button
              className="button tiny radius secondary"
              style={{ marginBottom: 0, border: '1px solid #bbb' }}
              title={
                genes.length > MAX_LIST_GENES
                  ? 'The gene list tools take at most ' + MAX_LIST_GENES.toLocaleString() + ' genes'
                  : 'Replace the gene list with the yeast genes in this table and analyze them'
              }
              disabled={genes.length > MAX_LIST_GENES}
              onClick={() => this.analyzeTableGenes(result)}
            >
              Analyze the {genes.length.toLocaleString()} gene{genes.length === 1 ? '' : 's'} in this table
            </button>
          ) : null}
          {genes.length > MAX_LIST_GENES ? (
            <small> (too many to analyze; at most {MAX_LIST_GENES.toLocaleString()} genes)</small>
          ) : null}
        </div>
        <table className="table">
          <thead>
            <tr>
              {result.columns.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((v, j) => (
                  <td key={j}>{String(v).length > 80 ? String(v).slice(0, 80) + '…' : v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  },

  renderExpressionPanel() {
    const ids = this.resolvedIds();
    if (!this.state.resolution || !ids.length) return null;
    if (!this.state.showExpression) {
      return (
        <div className="panel">
          <h3>Expression</h3>
          <p>
            Heatmap of log2 expression ratios for the list across the SGD expression datasets (the data behind SPELL),
            clustered, with the datasets where these genes respond most shown first.
          </p>
          <button className="button small" onClick={() => this.setState({ showExpression: true })}>
            Show expression heatmap
          </button>
        </div>
      );
    }
    return <ExpressionHeatmap geneIds={ids} />;
  },

  renderNetworkPanel() {
    const ids = this.resolvedIds();
    if (!this.state.resolution || !ids.length) return null;
    if (!this.state.showNetwork) {
      return (
        <div className="panel">
          <h3>Network</h3>
          <p>
            Network of the list genes connected by physical and genetic interactions, transcriptional regulation,
            co-expression and shared GO annotations, optionally with the genes that connect them.
          </p>
          <button className="button small radius" onClick={() => this.setState({ showNetwork: true })}>
            Show network
          </button>
        </div>
      );
    }
    return (
      <NetworkGraph
        geneIds={ids}
        highlight={this.state.networkHighlight}
        onClearHighlight={() => this.setState({ networkHighlight: null })}
        onVisibleGenesChange={(ids) => {
          const prev = this.state.networkGeneIds;
          if (!prev || prev.join() !== ids.join()) this.setState({ networkGeneIds: ids });
        }}
        onAnalyzeGenes={this.analyzeGenes}
      />
    );
  },

  renderSourceTabs() {
    return (
      <div style={{ marginBottom: '0.75rem' }}>
        <style>{SOURCE_PICKER_CSS}</style>
        <div style={{ marginBottom: '0.25rem' }}>
          <b>Make the list from</b>
        </div>
        <div className="gla-sources">
          {SOURCE_GROUPS.map((group) => (
            <div key={group.label} className="gla-source-row">
              <span className="gla-source-group">{group.label}</span>
              <span className="gla-source-chips">
                {group.keys.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={'gla-chip' + (this.state.listSource === key ? ' active' : '')}
                    aria-pressed={this.state.listSource === key}
                    onClick={() => this.setListSource(key)}
                  >
                    {SOURCE_LABEL[key]}
                  </button>
                ))}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  },

  renderPasteInput() {
    return (
      <label>
        <b>Gene list</b> (one per line, or separated by spaces/commas). Accepts gene and systematic names, aliases,
        SGDIDs, UniProtKB, NCBI Gene and RefSeq IDs.
        <textarea
          rows="12"
          value={this.state.genes}
          onChange={(e) => this.setState({ genes: e.target.value, sourceNote: null })}
          placeholder="e.g. ACT1, YFL039C, S000001855, P60010"
        />
      </label>
    );
  },

  renderGoInput() {
    return (
      <div>
        <label>
          <b>GO term</b> (term name or GO ID)
          <input
            type="text"
            value={this.state.goQuery}
            onChange={(e) => this.handleGoQueryChange(e.target.value)}
            placeholder="e.g. trehalose metabolic process or GO:0005991"
            autoComplete="off"
            style={{ marginBottom: 0 }}
          />
        </label>
        {this.state.goSuggestions.length ? (
          <ul
            className="no-bullet"
            style={{ border: '1px solid #ccc', margin: 0, maxHeight: '18rem', overflowY: 'auto', background: '#fff' }}
          >
            {this.state.goSuggestions.map((term) => (
              <li key={term.id} style={{ borderBottom: '1px solid #eee', padding: '0.25rem 0.5rem' }}>
                <a onClick={() => this.selectGoTerm(term)}>{term.display_name}</a>{' '}
                <small>
                  {term.id} · {term.namespace}
                </small>
              </li>
            ))}
          </ul>
        ) : null}
        <div style={{ marginTop: '0.75rem' }}>
          <input
            type="checkbox"
            id="gla_go_descendants"
            checked={this.state.goDescendants}
            onChange={() => this.setState({ goDescendants: !this.state.goDescendants })}
          />
          <label htmlFor="gla_go_descendants">Include genes annotated to descendant (more specific) terms</label>
        </div>
        <div>
          Annotation types:{' '}
          {GO_ANNOTATION_TYPES.map((type) => (
            <span key={type}>
              <input
                type="checkbox"
                id={'gla_go_' + type}
                checked={this.state.goTypes[type]}
                onChange={() => this.toggleGoType(type)}
              />
              <label htmlFor={'gla_go_' + type}>{type}</label>
            </span>
          ))}
        </div>
        <p>
          <small>
            NOT annotations are left out. The genes are put in the gene list box, so you can edit the list and re-run it
            from the Paste genes tab.
          </small>
        </p>
      </div>
    );
  },

  renderPhenotypeInput() {
    const terms = this.state.phenotypeTerms;
    return (
      <div>
        <label>
          <b>Phenotype</b> (observable; number of genes in parentheses, including more specific terms)
          <select
            value={this.state.phenotypeTerm}
            onChange={(e) => this.setState({ phenotypeTerm: e.target.value })}
            disabled={!terms}
          >
            <option value="">{terms ? 'Choose a phenotype…' : 'Loading phenotype terms…'}</option>
            {/* keep a linked term selectable while the list loads */}
            {!terms && this.state.phenotypeTerm ? (
              <option value={this.state.phenotypeTerm}>{this.state.phenotypeTerm}</option>
            ) : null}
            {/* a term with two parents is listed under both */}
            {(terms || []).map((term, i) => (
              <option key={term.id + '_' + i} value={term.id}>
                {'\u00a0\u00a0\u00a0'.repeat(term.depth)}
                {term.display_name} ({term.gene_count})
              </option>
            ))}
          </select>
        </label>
        <div>
          <input
            type="checkbox"
            id="gla_pheno_descendants"
            checked={this.state.phenotypeDescendants}
            onChange={() => this.setState({ phenotypeDescendants: !this.state.phenotypeDescendants })}
          />
          <label htmlFor="gla_pheno_descendants">Include genes annotated to descendant (more specific) terms</label>
        </div>
        <label>
          Qualifier
          <select
            value={this.state.phenotypeQualifier}
            onChange={(e) => this.setState({ phenotypeQualifier: e.target.value })}
          >
            <option value="">Any except normal (no phenotype observed)</option>
            <option value={ANY_QUALIFIER}>Any, including normal</option>
            {this.state.phenotypeQualifiers.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
        </label>
        <p>
          <small>
            The genes are put in the gene list box, so you can edit the list and re-run it from the Paste genes tab.
          </small>
        </p>
      </div>
    );
  },

  renderForm() {
    const source = this.state.listSource;
    const pending = this.state.isPending || this.state.termPending;
    return (
      <form onSubmit={this.handleSubmit}>
        <div className="row">
          <div className="large-6 columns">
            {this.renderSourceTabs()}
            {source === 'go' ? this.renderGoInput() : null}
            {source === 'phenotype' ? this.renderPhenotypeInput() : null}
            {this.isTermSource(source) ? this.renderCategoryTermInput() : null}
            {source === 'paste' ? this.renderPasteInput() : null}
            {source === 'paste' ? (
              <a onClick={() => this.setState({ genes: EXAMPLE_LIST, sourceNote: null })}>Use example list</a>
            ) : null}
            {source === 'paste' ? ' | ' : null}
            <a onClick={() => this.setState({ showBackground: !this.state.showBackground })}>
              {this.state.showBackground ? 'Use default background' : 'Use a custom background list'}
            </a>
            {this.state.showBackground ? (
              <label style={{ marginTop: '1rem' }}>
                <b>Background list</b> (e.g. all genes detected in your screen). By default each category uses all
                genes with at least one annotation in that category.
                <textarea
                  rows="6"
                  value={this.state.background}
                  onChange={(e) => this.setState({ background: e.target.value })}
                />
              </label>
            ) : null}
          </div>
          <div className="large-6 columns">
            <b>Enrichment categories</b> <small>(uncheck all to only map IDs and download annotations)</small>
            {CATEGORIES.map((c) => (
              <div key={c.key}>
                <input
                  type="checkbox"
                  id={'gla_' + c.key}
                  checked={this.state.categories[c.key]}
                  onChange={() => this.toggleCategory(c.key)}
                />
                <label htmlFor={'gla_' + c.key}>{c.label}</label>
              </div>
            ))}
            <label style={{ marginTop: '1rem' }}>
              <b>FDR cutoff</b> (Benjamini-Hochberg)
              <select value={this.state.fdr} onChange={(e) => this.setState({ fdr: e.target.value })}>
                {FDR_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <p>
              <small>
                GO categories use GO Term Finder with the default genome background and take longer to compute.
              </small>
            </p>
          </div>
        </div>
        <div className="row">
          <div
            className="large-12 columns"
            style={{ margin: '1rem 0 2rem', paddingBottom: '1.5rem', borderBottom: '1px solid #ddd' }}
          >
            <button
              type="submit"
              className="button radius"
              style={{ marginBottom: 0, marginRight: '0.75rem' }}
              disabled={pending}
            >
              {pending ? 'Running…' : source === 'paste' ? 'Analyze' : 'Get genes and analyze'}
            </button>
            <button
              type="button"
              className="button radius secondary"
              style={{ marginBottom: 0, border: '1px solid #bbb' }}
              onClick={this.handleReset}
            >
              Reset
            </button>
          </div>
        </div>
      </form>
    );
  },

  renderResolution() {
    const resolution = this.state.resolution;
    if (!resolution) return null;
    const s = resolution.summary;
    const rows = resolution.results.filter(
      (r) =>
        this.state.showAllResolution ||
        r.status !== 'matched' ||
        r.also_alias_of.length ||
        ['gene name', 'systematic name', 'SGDID'].indexOf(r.match_type) < 0
    );
    return (
      <div className="panel">
        <h3>Gene identifiers</h3>
        {this.renderSourceNote()}
        <p>
          {s.total} entered: <span className="label success">{s.matched} matched</span>{' '}
          <span className="label warning">{s.ambiguous} ambiguous</span>{' '}
          <span className="label alert">{s.retired} retired</span>{' '}
          <span className="label alert">{s.not_found} not found</span> → {s.unique_loci} unique genes used.{' '}
          <a onClick={this.downloadResolution}>Download mapping (TSV)</a>
        </p>
        {rows.length ? (
          <table className="table">
            <thead>
              <tr>
                <th>Input</th>
                <th>Status</th>
                <th>Matched as</th>
                <th>SGD gene</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.input}>
                  <td>{r.input}</td>
                  <td>
                    <span className={'label ' + STATUS_LABEL[r.status]}>{r.status.replace('_', ' ')}</span>
                  </td>
                  <td>{r.match_type}</td>
                  <td>{this.renderMatchedLoci(r)}</td>
                  <td>{this.renderResolutionNote(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>All identifiers matched a current gene name, systematic name or SGDID.</p>
        )}
        <a onClick={() => this.setState({ showAllResolution: !this.state.showAllResolution })}>
          {this.state.showAllResolution ? 'Show only identifiers needing attention' : 'Show all identifiers'}
        </a>
        {resolution.summary.ambiguous ? (
          <p style={{ marginTop: '1rem' }}>
            <button className="button tiny" onClick={this.applyAmbiguousChoices} disabled={this.state.isPending}>
              Apply selected ambiguous genes
            </button>
          </p>
        ) : null}
      </div>
    );
  },

  renderCategoryTermInput() {
    const category = this.termCategoryKey();
    const info = TERM_CATEGORIES[category];
    return (
      <div>
        {category === 'goslim' ? (
          this.renderGoslimSelect(info)
        ) : (
          <label>
            <b>{info.label}</b> ({info.help})
            <input
              type="text"
              value={this.state.termQuery}
              onChange={(e) => this.handleTermQueryChange(e.target.value)}
              placeholder={info.placeholder}
              autoComplete="off"
              style={{ marginBottom: 0 }}
            />
          </label>
        )}
        {this.state.termSuggestions.length ? (
          <ul
            className="no-bullet"
            style={{ border: '1px solid #ccc', margin: 0, maxHeight: '18rem', overflowY: 'auto', background: '#fff' }}
          >
            {this.state.termSuggestions.map((term) => (
              <li key={term.key} style={{ borderBottom: '1px solid #eee', padding: '0.25rem 0.5rem' }}>
                <a onClick={() => this.selectTerm(term)}>{term.display_name}</a>
                {term.synonym ? ' (' + term.synonym + ')' : ''}{' '}
                <small>
                  {term.accession ? term.accession : ''}
                  {term.accession && term.gene_count !== null && term.gene_count !== undefined ? ' · ' : ''}
                  {term.gene_count !== null && term.gene_count !== undefined
                    ? term.gene_count + ' gene' + (term.gene_count === 1 ? '' : 's')
                    : ''}
                  {term.citation ? ' · ' + shorten(term.citation.replace(term.display_name, '').trim(), 110) : ''}
                  {term.description ? ' · ' + shorten(term.description, 110) : ''}
                </small>
              </li>
            ))}
          </ul>
        ) : null}
        {category === 'disease' ? (
          <div style={{ marginTop: '0.75rem' }}>
            <input
              type="checkbox"
              id="gla_term_descendants"
              checked={this.state.termDescendants}
              onChange={() => this.setState({ termDescendants: !this.state.termDescendants })}
            />
            <label htmlFor="gla_term_descendants">Include genes annotated to descendant (more specific) terms</label>
          </div>
        ) : null}
        {category === 'paper' ? (
          <label style={{ marginTop: '0.75rem' }}>
            Literature topic
            <select value={this.state.termTopic} onChange={(e) => this.setState({ termTopic: e.target.value })}>
              <option value="">Any topic</option>
              {LITERATURE_TOPICS.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {category === 'coexpression' ? (
          <label style={{ marginTop: '0.75rem' }}>
            Co-expressed genes to include
            <select value={this.state.termTop} onChange={(e) => this.setState({ termTop: e.target.value })}>
              {COEXPRESSION_TOP.map((top) => (
                <option key={top} value={top}>
                  Top {top}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <p style={{ marginTop: '0.75rem' }}>
          <small>
            {category === 'disease' ? 'NOT annotations are left out. ' : ''}
            {category === 'regulator' ? 'Targets of transcriptional regulation. ' : ''}
            {category === 'chemical'
              ? 'Genes with a mutant phenotype observed with the chemical in the conditions ("normal" results left out). '
              : ''}
            {category === 'paper' ? 'Genes the Literature Guide links to the paper. ' : ''}
            {category === 'coexpression'
              ? 'Co-expression across SGD expression datasets (as on the gene Expression pages). '
              : ''}
            The genes are put in the gene list box, so you can edit the list and re-run it from the Paste genes tab.
          </small>
        </p>
      </div>
    );
  },

  renderGoslimSelect(info) {
    const terms = this.state.goslimTerms;
    const choice = this.state.termChoice;
    return (
      <label>
        <b>{info.label}</b> ({info.help})
        <select
          value={choice ? choice.key : ''}
          disabled={!terms}
          onChange={(e) => {
            const term = (terms || []).find((t) => t.key === e.target.value);
            this.setState({ termChoice: term || null, termQuery: term ? this.termLabel(term) : '' });
          }}
        >
          <option value="">{terms ? 'Choose a GO slim term…' : 'Loading GO slim terms…'}</option>
          {/* keep a linked term selectable while the list loads */}
          {!terms && choice ? <option value={choice.key}>{choice.display_name}</option> : null}
          {(terms || []).map((term) => (
            <option key={term.key} value={term.key}>
              {term.display_name} ({term.gene_count})
            </option>
          ))}
        </select>
      </label>
    );
  },

  renderSourceNote() {
    const note = this.state.sourceNote;
    if (!note) return null;
    return (
      <p>
        List built from the {note.count} genes {note.relation}{' '}
        {note.link ? (
          <a href={note.link} target={LINK_TARGET}>
            {note.label}
          </a>
        ) : (
          note.label
        )}
        {note.termCount > 1 ? ' or its ' + (note.termCount - 1) + ' descendant terms' : ''}
        {note.detail ? ' (' + note.detail + ')' : ''}.
      </p>
    );
  },

  renderMatchedLoci(r) {
    if (r.status === 'ambiguous') {
      return (
        <select
          value={this.state.ambiguousChoices[r.input] || ''}
          onChange={(e) => this.chooseAmbiguous(r.input, e.target.value)}
        >
          <option value="">-- exclude --</option>
          {r.loci.map((l) => (
            <option key={l.id} value={l.id}>
              {locusName(l)}
            </option>
          ))}
        </select>
      );
    }
    return r.loci.map((l) => (
      <a key={l.id} href={l.link} target={LINK_TARGET}>
        {locusName(l)}
      </a>
    ));
  },

  renderResolutionNote(r) {
    if (r.status === 'retired') {
      return r.retired.systematic_name + ' (' + r.retired.sgdid + ') is ' + r.retired.status + ' in SGD';
    }
    if (r.status === 'not_found') return 'No SGD gene with this name or ID';
    if (r.status === 'ambiguous') return 'Shared by ' + r.loci.length + ' genes; choose one or leave excluded';
    if (r.also_alias_of.length) {
      return 'Also an alias of ' + r.also_alias_of.map((a) => locusName(a)).join(', ');
    }
    return null;
  },

  renderEnrichment() {
    const enrichment = this.state.enrichment;
    if (!enrichment) return null;
    return (
      <div>
        <h3>Enrichment</h3>
        <p>
          {enrichment.gene_count} genes; FDR ≤ {enrichment.fdr_cutoff}; at least {enrichment.min_overlap} genes per
          term; background: {enrichment.background}.
        </p>
        {enrichment.categories.map((c) => this.renderCategory(c))}
      </div>
    );
  },

  renderCategory(category) {
    const expanded = this.state.expanded[category.category];
    const results = expanded ? category.results : category.results.slice(0, 10);
    const isGo = category.category.indexOf('go_') === 0;
    // GO rows carry counts and genes when GO Term Finder's full table was available, but never an FDR
    const hasCounts = results.some((r) => r.background_count != null);
    const hasFdr = results.some((r) => r.fdr != null);
    return (
      <div key={category.category} className="panel">
        <h4 style={{ fontSize: '1.4rem' }}>
          {category.label}{' '}
          <small style={{ fontSize: '0.95rem', color: '#555', display: 'inline-block' }}>
            {category.results.length} significant term{category.results.length === 1 ? '' : 's'}
            {isGo
              ? ''
              : ' · ' +
                category.list_annotated +
                ' of your genes annotated · ' +
                category.terms_tested +
                ' terms tested'}
          </small>
        </h4>
        {category.note ? <p style={{ fontSize: '0.95rem', color: '#555' }}>{category.note}</p> : null}
        {results.length ? (
          <table className="table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Term</th>
                <th>Genes in list</th>
                {hasCounts ? <th>Genes in background</th> : null}
                {hasCounts ? <th>Fold</th> : null}
                <th>P-value</th>
                {hasFdr ? <th>FDR</th> : null}
                {hasCounts ? <th>Genes</th> : null}
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.term.id}>
                  <td>
                    {r.term.link ? (
                      <a href={r.term.link} target={LINK_TARGET}>
                        {r.term.display_name}
                      </a>
                    ) : (
                      r.term.display_name
                    )}
                    {this.state.showNetwork && !isGo && this.inNetwork(r) ? (
                      <small>
                        {' '}
                        <a
                          title="Highlight these genes in the network"
                          onClick={() => this.highlightInNetwork(category, r)}
                        >
                          (show in network)
                        </a>
                      </small>
                    ) : null}
                  </td>
                  <td>{hasCounts ? r.list_count + ' / ' + r.list_total : r.list_count}</td>
                  {hasCounts ? <td>{r.background_count + ' / ' + r.background_total}</td> : null}
                  {hasCounts ? <td>{r.fold_enrichment}</td> : null}
                  <td>{formatP(r.pvalue)}</td>
                  {hasFdr ? <td>{formatP(r.fdr)}</td> : null}
                  {hasCounts ? (
                    <td>
                      {r.genes.map((g, i) => (
                        <span key={g.id}>
                          {i ? ', ' : ''}
                          <a href={g.link} target={LINK_TARGET}>
                            {g.display_name}
                          </a>
                        </span>
                      ))}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No significantly enriched terms.</p>
        )}
        {category.results.length > 10 ? (
          <a onClick={() => this.toggleExpanded(category.category)}>
            {expanded ? 'Show top 10' : 'Show all ' + category.results.length}
          </a>
        ) : null}
        {category.results.length ? (
          <span>
            {category.results.length > 10 ? ' | ' : ''}
            <a onClick={() => this.downloadCategory(category)}>Download (TSV)</a>
          </span>
        ) : null}
        {category.truncated ? (
          <p>
            <small>Only the top {category.results.length} terms are shown.</small>
          </p>
        ) : null}
      </div>
    );
  },

  render() {
    return (
      <div>
        <h1>Gene List Analysis</h1>
        <hr />
        <p>
          Map a list of yeast gene identifiers to current SGD genes, find transcriptional regulators, phenotypes,
          complexes, pathways, protein domains and diseases that are over-represented in the list, view the genes'
          expression across SGD expression datasets, and download SGD annotations for the genes.
        </p>
        {this.renderForm()}
        {this.state.error ? <div className="alert-box alert">{this.state.error}</div> : null}
        {this.state.isPending || this.state.termPending ? <div className="sgd-loader" /> : null}
        {this.renderResolution()}
        {this.renderAnnotationPanel()}
        {this.renderExpressionPanel()}
        {this.renderNetworkPanel()}
        {this.renderEnrichment()}
      </div>
    );
  },
});

export default GeneListAnalysis;
