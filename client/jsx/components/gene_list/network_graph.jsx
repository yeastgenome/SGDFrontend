import React from 'react';
import createReactClass from 'create-react-class';
import PropTypes from 'prop-types';

const NETWORK_URL = '/backend/gene_list/network';
// Links from the results open in one shared tab so the analysis on this page is kept
const LINK_TARGET = 'sgd_gene_list_link';
// Cytoscape.js 3.x (static/js/build/cytoscape3.min.js), loaded the first
// time a network is shown; other pages use the old 2.x build
const CYTOSCAPE_URL = '/static/js/build/cytoscape3.min.js';

const EDGE_TYPES = [
  {
    key: 'physical',
    label: 'Physical interactions',
    short: 'physical interactions',
    color: '#1f77b4',
    style: 'solid',
    checked: true,
  },
  {
    key: 'regulation',
    label: 'Regulation (regulator → target)',
    short: 'regulation',
    color: '#e6550d',
    style: 'solid',
    checked: true,
  },
  {
    key: 'genetic',
    label: 'Genetic interactions',
    short: 'genetic interactions',
    color: '#2ca02c',
    style: 'dashed',
    checked: false,
  },
  {
    key: 'coexpression',
    label: 'Co-expression',
    short: 'co-expression',
    color: '#9467bd',
    style: 'dotted',
    checked: false,
  },
  {
    key: 'shared_go',
    label: 'Shared GO annotations',
    short: 'shared GO annotations',
    noun: 'specific GO terms',
    color: '#8c6d31',
    style: 'solid',
    checked: false,
  },
  {
    key: 'complex',
    label: 'Same complex',
    short: 'same complex',
    noun: 'complexes',
    color: '#d62728',
    style: 'solid',
    checked: false,
  },
  {
    key: 'pathway',
    label: 'Same pathway',
    short: 'same pathway',
    noun: 'pathways',
    color: '#17becf',
    style: 'solid',
    checked: false,
  },
  {
    key: 'phenotype',
    label: 'Shared phenotypes',
    short: 'shared phenotypes',
    noun: 'mutant phenotypes',
    color: '#e377c2',
    style: 'dashed',
    checked: false,
  },
  {
    key: 'disease',
    label: 'Shared human disease',
    short: 'shared disease',
    noun: 'Disease Ontology terms',
    color: '#7f7f7f',
    style: 'dashed',
    checked: false,
  },
  {
    key: 'domain',
    label: 'Shared protein domains',
    short: 'shared domains',
    noun: 'InterPro entries',
    color: '#bcbd22',
    style: 'dotted',
    checked: false,
  },
  {
    key: 'paper',
    label: 'Co-cited papers',
    short: 'co-cited papers',
    noun: 'papers',
    color: '#393b79',
    style: 'dashed',
    checked: false,
  },
  {
    key: 'paralog',
    label: 'Paralogs',
    short: 'paralogs',
    color: '#637939',
    style: 'solid',
    checked: false,
  },
];
const EDGE_TYPE = {};
EDGE_TYPES.forEach((t) => {
  EDGE_TYPE[t.key] = t;
});
const EVIDENCE_OPTIONS = ['1', '2', '3', '5', '10'];
const NEIGHBOR_OPTIONS = ['0', '10', '25', '50'];
const LAYOUTS = [
  { key: 'cose', label: 'Force-directed' },
  { key: 'concentric', label: 'By number of connections' },
  { key: 'circle', label: 'Circle' },
];
const LIST_COLOR = '#6787ab';
const NEIGHBOR_COLOR = '#c7c7c7';
const HIGHLIGHT_COLOR = '#f2b705';
// largest zoom when fitting a network into the frame
const MAX_FIT_ZOOM = 1.5;

let cytoscapeLoading = null;

function loadCytoscape() {
  if (!cytoscapeLoading) {
    cytoscapeLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = CYTOSCAPE_URL;
      script.onload = () => resolve(window.cytoscape);
      script.onerror = () => {
        cytoscapeLoading = null;
        reject(new Error('Could not load the network viewer'));
      };
      document.head.appendChild(script);
    });
  }
  return cytoscapeLoading;
}

function postJson(url, body) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then((response) => {
    if (!response.ok) throw new Error('Server returned ' + response.status);
    return response.json();
  });
}

function edgeSummary(edge) {
  if (edge.type === 'coexpression') {
    return 'co-expression score ' + edge.score + ' (rank ' + edge.rank + ' among top co-expressed genes)';
  }
  if (edge.type === 'paralog') return 'paralogs';
  if (EDGE_TYPE[edge.type].noun) {
    // gene -> term edges (terms drawn as nodes) have no shared_terms
    if (edge.shared_terms === undefined) return 'annotated to the term';
    return edge.shared_terms + ' shared ' + EDGE_TYPE[edge.type].noun + ': ' + edge.detail.join(', ');
  }
  let text =
    edge.evidence +
    ' record' +
    (edge.evidence === 1 ? '' : 's') +
    ', ' +
    edge.references +
    ' reference' +
    (edge.references === 1 ? '' : 's');
  if (edge.detail && edge.detail.length) text += ' · ' + edge.detail.join(', ');
  if (edge.direction) text += ' · ' + edge.direction;
  if (edge.high_throughput_only) text += ' · high-throughput only';
  return text;
}

const isTerm = (n) => n.kind === 'term';
const TERM_KINDS = EDGE_TYPES.filter((t) => t.noun).map((t) => t.key);

// what a term node is, e.g. "complex · 4 list genes of 7"
function termSummary(t) {
  const kind = { shared_go: 'GO term', domain: 'InterPro entry' }[t.term_type] || t.term_type;
  return (
    kind +
    (t.term_id && t.term_type === 'shared_go' ? ' ' + t.term_id : '') +
    ' · ' +
    t.list_genes +
    ' list genes of ' +
    t.genome_genes +
    ' in the genome'
  );
}

const NetworkGraph = createReactClass({
  displayName: 'NetworkGraph',

  propTypes: {
    geneIds: PropTypes.array.isRequired,
    // {label, ids} of an enrichment term to highlight, or null
    highlight: PropTypes.object,
    onClearHighlight: PropTypes.func,
    onAnalyzeGenes: PropTypes.func,
    onVisibleGenesChange: PropTypes.func,
  },

  getInitialState() {
    let edgeTypes = {};
    EDGE_TYPES.forEach((t) => {
      edgeTypes[t.key] = t.checked;
    });
    return {
      edgeTypes: edgeTypes,
      minEvidence: '', // '' = the backend default (1 for lists under 100 genes, else 2)
      neighbors: '0',
      layout: 'cose',
      hideUnconnected: true,
      termNodes: false,
      termLabels: false,
      data: null,
      pending: false,
      error: null,
      info: null,
    };
  },

  componentDidMount() {
    this.load();
  },

  componentDidUpdate(prevProps) {
    // compare contents: the parent passes a new array on every render
    if (prevProps.geneIds.join() !== this.props.geneIds.join()) {
      // a new list gets the default evidence threshold for its size
      this.setState({ minEvidence: '' }, () => this.load());
    } else if (prevProps.highlight !== this.props.highlight) {
      this.applyHighlight();
    }
  },

  componentWillUnmount() {
    if (this.cy) this.cy.destroy();
  },

  load() {
    const edgeTypes = EDGE_TYPES.filter((t) => this.state.edgeTypes[t.key]).map((t) => t.key);
    if (!edgeTypes.length) {
      this.setState({ error: 'Choose at least one kind of connection.' });
      return;
    }
    let body = {
      bioent_ids: this.props.geneIds,
      edge_types: edgeTypes,
      neighbors: parseInt(this.state.neighbors),
      term_nodes: this.state.termNodes && TERM_KINDS.some((k) => this.state.edgeTypes[k]),
    };
    if (this.state.minEvidence) body.min_evidence = parseInt(this.state.minEvidence);
    this.setState({ pending: true, error: null, info: null });
    Promise.all([postJson(NETWORK_URL, body), loadCytoscape()])
      .then(([data, cytoscape]) => {
        if (data.error) throw new Error(data.error);
        this.cytoscape = cytoscape;
        this.setState({ data: data, pending: false, minEvidence: String(data.min_evidence) }, () => this.draw());
      })
      .catch((err) => this.setState({ pending: false, error: err.message }));
  },

  setOption(change, reload) {
    this.setState(change, () => (reload ? this.load() : this.draw()));
  },

  // restyle in place: a redraw would rerun the layout and move every node
  toggleTermLabels() {
    const termLabels = !this.state.termLabels;
    this.setState({ termLabels: termLabels });
    if (this.cy) {
      this.cy
        .style()
        .selector('node.term')
        .style('label', termLabels ? 'data(label)' : '')
        // later rules win in Cytoscape, so restate the hover / clicked labels after it
        .selector('node.term.hover, node.term.shown')
        .style('label', 'data(label)')
        .update();
    }
  },

  toggleEdgeType(key) {
    let edgeTypes = Object.assign({}, this.state.edgeTypes);
    edgeTypes[key] = !edgeTypes[key];
    this.setOption({ edgeTypes: edgeTypes }, true);
  },

  visibleNodes() {
    const data = this.state.data;
    if (!data) return [];
    return this.state.hideUnconnected ? data.nodes.filter((n) => n.degree > 0) : data.nodes;
  },

  draw() {
    const data = this.state.data;
    if (!data || !this.container || !this.cytoscape) return;
    if (this.cy) this.cy.destroy();
    const nodes = this.visibleNodes();
    if (this.props.onVisibleGenesChange) {
      this.props.onVisibleGenesChange(nodes.filter((n) => !isTerm(n)).map((n) => n.id));
    }
    const maxDegree = Math.max(1, ...nodes.filter((n) => !isTerm(n)).map((n) => n.degree));
    const maxListGenes = Math.max(1, ...nodes.filter(isTerm).map((n) => n.list_genes));
    // with term boxes, keep the gene circles small enough not to cover them
    const geneSize = nodes.some(isTerm) ? [14, 12] : [16, 24];
    // line width by strength within each kind of edge
    let maxWeight = {};
    data.edges.forEach((e) => {
      maxWeight[e.type] = Math.max(maxWeight[e.type] || 0, e.weight);
    });
    const elements = nodes
      .map((n) =>
        isTerm(n)
          ? {
              group: 'nodes',
              data: {
                id: 'n' + n.id,
                gene: n,
                label: n.name.length > 30 ? n.name.slice(0, 28) + '…' : n.name,
                size: 14 + (18 * n.list_genes) / maxListGenes,
                color: EDGE_TYPE[n.term_type].color,
              },
              classes: 'term',
            }
          : {
              group: 'nodes',
              data: {
                id: 'n' + n.id,
                gene: n,
                label: n.name,
                size: geneSize[0] + (geneSize[1] * n.degree) / maxDegree,
              },
              classes: n.in_list ? 'list' : 'neighbor',
            }
      )
      .concat(
        data.edges.map((e, i) => ({
          group: 'edges',
          data: {
            id: 'e' + i,
            source: 'n' + e.source,
            target: 'n' + e.target,
            edge: e,
            width: 1 + (4 * e.weight) / (maxWeight[e.type] || 1),
          },
          classes: e.type,
        }))
      );
    let style = [
      {
        selector: 'node',
        style: {
          label: 'data(label)',
          width: 'data(size)',
          height: 'data(size)',
          'font-size': 10,
          'text-valign': 'bottom',
          'text-margin-y': 2,
          'background-color': LIST_COLOR,
          'border-width': 1,
          'border-color': '#fff',
        },
      },
      { selector: 'node.neighbor', style: { 'background-color': NEIGHBOR_COLOR, 'border-color': '#888' } },
      {
        selector: 'node.term',
        style: {
          shape: 'round-rectangle',
          'background-color': 'data(color)',
          'background-opacity': 0.25,
          'border-color': 'data(color)',
          'border-width': 2,
          'font-style': 'italic',
          color: '#444',
          // unless asked for, labels only on hover or around a clicked node, so they don't pile up
          label: this.state.termLabels ? 'data(label)' : '',
        },
      },
      { selector: 'node.term.hover, node.term.shown', style: { label: 'data(label)', 'z-index': 10 } },
      { selector: 'node.highlight', style: { 'border-width': 4, 'border-color': HIGHLIGHT_COLOR } },
      { selector: 'node.selected', style: { 'border-width': 4, 'border-color': '#333' } },
      { selector: '.faded', style: { opacity: 0.15 } },
      { selector: 'edge', style: { width: 'data(width)', 'curve-style': 'bezier', opacity: 0.7 } },
    ];
    EDGE_TYPES.forEach((t) => {
      style.push({ selector: 'edge.' + t.key, style: { 'line-color': t.color, 'line-style': t.style } });
    });
    style.push({
      selector: 'edge.regulation',
      style: { 'target-arrow-shape': 'triangle', 'target-arrow-color': EDGE_TYPE.regulation.color },
    });
    let layout = { name: this.state.layout, animate: false, fit: true, padding: 20 };
    if (this.state.layout === 'concentric') {
      layout.concentric = (node) => node.data('gene').degree;
      layout.levelWidth = () => Math.max(1, maxDegree / 6);
    }
    if (this.state.layout === 'cose') {
      layout.nodeRepulsion = () => 8000;
      layout.numIter = nodes.length > 500 ? 300 : 1000;
    }
    this.cy = this.cytoscape({
      container: this.container,
      elements: elements,
      style: style,
      minZoom: 0.02,
      maxZoom: 4,
      wheelSensitivity: 0.3,
    });
    // the layout's own fit leaves out the labels under the nodes, so fit
    // again afterwards with labels, and don't blow small networks up
    const cy = this.cy;
    const run = cy.layout(layout);
    run.one('layoutstop', () => {
      cy.fit(cy.elements(), 30);
      if (cy.zoom() > MAX_FIT_ZOOM) {
        cy.zoom(MAX_FIT_ZOOM);
        cy.center();
      }
    });
    run.run();
    this.cy.on('mouseover', 'node', (e) => {
      e.target.addClass('hover');
      this.showNode(e.target);
    });
    this.cy.on('mouseout', 'node', (e) => e.target.removeClass('hover'));
    this.cy.on('mouseover', 'edge', (e) => this.showEdge(e.target));
    this.cy.on('tap', 'node', (e) => this.selectNode(e.target));
    this.cy.on('tap', (e) => {
      if (e.target === this.cy) this.selectNode(null);
    });
    this.applyHighlight();
  },

  showNode(node) {
    const gene = node.data('gene');
    this.setState({ info: { gene: gene } });
  },

  showEdge(edge) {
    const e = edge.data('edge');
    this.setState({
      info: {
        edge: e,
        source: edge.source().data('gene'),
        target: edge.target().data('gene'),
      },
    });
  },

  selectNode(node) {
    if (!this.cy) return;
    this.cy.elements().removeClass('faded selected shown');
    if (!node) return;
    const neighborhood = node.closedNeighborhood();
    this.cy.elements().not(neighborhood).addClass('faded');
    neighborhood.nodes().addClass('shown');
    node.addClass('selected');
    this.showNode(node);
  },

  applyHighlight() {
    if (!this.cy) return;
    this.cy.nodes().removeClass('highlight');
    const highlight = this.props.highlight;
    if (!highlight) return;
    let ids = {};
    highlight.ids.forEach((id) => {
      ids['n' + id] = true;
    });
    this.cy.nodes().forEach((n) => {
      if (ids[n.id()]) n.addClass('highlight');
    });
  },

  downloadPng() {
    if (!this.cy) return;
    const link = document.createElement('a');
    link.href = this.cy.png({ full: true, scale: 2, bg: '#ffffff' });
    link.download = 'sgd_gene_list_network.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  downloadEdges() {
    const data = this.state.data;
    if (!data) return;
    let genes = {};
    data.nodes.forEach((n) => {
      genes[n.id] = n;
    });
    const clean = (v) => String(v === null || v === undefined ? '' : v).replace(/[\t\n\r]+/g, ' ');
    let lines = [
      ['source', 'source_systematic_name', 'target', 'target_systematic_name', 'type', 'weight', 'details'].join('\t'),
    ];
    data.edges.forEach((e) => {
      const a = genes[e.source];
      const b = genes[e.target];
      const id = (n) => (isTerm(n) ? n.term_id || '' : n.systematic_name);
      lines.push([a.name, id(a), b.name, id(b), e.type, e.weight, edgeSummary(e)].map(clean).join('\t'));
    });
    const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/tab-separated-values' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'sgd_gene_list_network_edges.tsv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  analyzeNetworkGenes() {
    const nodes = this.visibleNodes().filter((n) => !isTerm(n));
    if (!nodes.length || !this.props.onAnalyzeGenes) return;
    this.props.onAnalyzeGenes(
      nodes.map((n) => n.systematic_name),
      'network of the previous list' + (this.state.data.neighbors_added ? ' (including neighbors)' : '')
    );
  },

  renderControls() {
    const data = this.state.data;
    const hasTermKind = TERM_KINDS.some((k) => this.state.edgeTypes[k]);
    return (
      <div>
        <div style={{ marginBottom: '0.5rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
          {EDGE_TYPES.map((t) => (
            <span key={t.key} style={{ marginRight: '1.25rem', whiteSpace: 'nowrap' }}>
              <input
                type="checkbox"
                id={'gla_net_' + t.key}
                checked={this.state.edgeTypes[t.key]}
                disabled={this.state.pending}
                onChange={() => this.toggleEdgeType(t.key)}
              />
              <label htmlFor={'gla_net_' + t.key}>
                <span
                  style={{
                    display: 'inline-block',
                    width: 24,
                    verticalAlign: 'middle',
                    marginRight: 4,
                    borderTop: '3px ' + t.style + ' ' + t.color,
                  }}
                />
                {t.label}
              </label>
            </span>
          ))}
        </div>
        <div className="row">
          <div className="large-3 medium-6 columns">
            <label>
              Minimum evidence <small>(interactions and regulation)</small>
              <select
                value={this.state.minEvidence}
                disabled={this.state.pending}
                onChange={(e) => this.setOption({ minEvidence: e.target.value }, true)}
              >
                {EVIDENCE_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v === '1' ? '1 record' : v + ' records'}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="large-3 medium-6 columns">
            <label>
              Add connecting genes <small>(not in the list)</small>
              <select
                value={this.state.neighbors}
                disabled={this.state.pending}
                onChange={(e) => this.setOption({ neighbors: e.target.value }, true)}
              >
                {NEIGHBOR_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v === '0' ? 'None' : 'Top ' + v + ' linking 2+ list genes'}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="large-3 medium-6 columns">
            <label>
              Layout
              <select value={this.state.layout} onChange={(e) => this.setOption({ layout: e.target.value })}>
                {LAYOUTS.map((l) => (
                  <option key={l.key} value={l.key}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="large-3 medium-6 columns" style={{ paddingTop: '1.5rem' }}>
            <input
              type="checkbox"
              id="gla_net_hide"
              checked={this.state.hideUnconnected}
              onChange={() => this.setOption({ hideUnconnected: !this.state.hideUnconnected })}
            />
            <label htmlFor="gla_net_hide">Hide unconnected list genes</label>
            <br />
            <input
              type="checkbox"
              id="gla_net_terms"
              checked={this.state.termNodes}
              disabled={this.state.pending || !hasTermKind}
              onChange={() => this.setOption({ termNodes: !this.state.termNodes }, true)}
            />
            <label
              htmlFor="gla_net_terms"
              style={hasTermKind ? null : { color: '#999' }}
              title={
                hasTermKind
                  ? 'Draw the shared terms as boxes linked to their genes; point at a box for its name'
                  : 'Tick a shared-term kind (GO, complex, pathway, phenotype, disease, domain, papers) to use this'
              }
            >
              Show shared terms as nodes
            </label>
            {hasTermKind ? null : (
              <div>
                <small style={{ color: '#999' }}>Tick a shared-term kind (GO, complex, pathway…) to use this</small>
              </div>
            )}
            {hasTermKind && this.state.termNodes ? (
              <div>
                <input
                  type="checkbox"
                  id="gla_net_term_labels"
                  checked={this.state.termLabels}
                  onChange={this.toggleTermLabels}
                />
                <label htmlFor="gla_net_term_labels" title="Otherwise point at a term box for its name">
                  Show term labels
                </label>
              </div>
            ) : null}
          </div>
        </div>
        {data ? this.renderSummary() : null}
      </div>
    );
  },

  renderSummary() {
    const data = this.state.data;
    const shown = this.visibleNodes().filter((n) => !isTerm(n)).length;
    const terms = data.nodes.filter(isTerm).length;
    const unconnected = data.nodes.filter((n) => n.in_list && n.degree === 0).length;
    return (
      <p style={{ marginBottom: '0.5rem' }}>
        {shown.toLocaleString()} genes ({data.list_size.toLocaleString()} in the list
        {data.neighbors_added ? ', ' + data.neighbors_added + ' connecting genes added' : ''}
        {this.state.hideUnconnected && unconnected ? ', ' + unconnected.toLocaleString() + ' unconnected hidden' : ''}
        ){terms ? ', ' + terms.toLocaleString() + ' terms' : ''}, {data.shown_edges.toLocaleString()} connections
        {data.shown_edges < data.total_edges ? ' of ' + data.total_edges.toLocaleString() : ''}
        {Object.keys(data.edge_counts).length
          ? ' (' +
            EDGE_TYPES.filter((t) => data.edge_counts[t.key])
              .map((t) => data.edge_counts[t.key].toLocaleString() + ' ' + t.short)
              .join(', ') +
            ')'
          : ''}
        . {data.notes.length ? <b>Note: {data.notes.join('; ')}.</b> : null}
      </p>
    );
  },

  renderInfo() {
    const info = this.state.info;
    let text = 'Point at a gene, term or connection for details; click one to show only its connections.';
    if (info && info.gene && isTerm(info.gene)) {
      const t = info.gene;
      text = (
        <span>
          {t.link ? (
            <a href={t.link} target={LINK_TARGET}>
              {t.name}
            </a>
          ) : (
            t.name
          )}{' '}
          · {termSummary(t)}
        </span>
      );
    } else if (info && info.gene) {
      const g = info.gene;
      text = (
        <span>
          <a href={g.link} target={LINK_TARGET}>
            {g.name}
          </a>{' '}
          {g.name !== g.systematic_name ? '(' + g.systematic_name + ')' : ''} ·{' '}
          {g.in_list ? 'in the list' : 'connecting gene'} · {g.degree} connection{g.degree === 1 ? '' : 's'}
          {g.description ? ' · ' + g.description : ''}
        </span>
      );
    } else if (info && info.edge) {
      const t = EDGE_TYPE[info.edge.type];
      text = (
        <span>
          <b style={{ color: t.color }}>{t.label.split(' (')[0]}</b>: {info.source.name}{' '}
          {info.edge.type === 'regulation' ? '→' : '–'} {info.target.name} · {edgeSummary(info.edge)}
        </span>
      );
    }
    // fixed single-line height so the graph doesn't move under the pointer
    return (
      <div
        style={{
          background: '#f4f4f4',
          padding: '0 0.6rem',
          height: '2rem',
          lineHeight: '2rem',
          fontSize: '0.9rem',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {text}
      </div>
    );
  },

  render() {
    const data = this.state.data;
    const highlight = this.props.highlight;
    return (
      <div className="panel">
        <h3>Network</h3>
        <p>
          How the genes in the list are connected: physical and genetic interactions (BioGRID), transcriptional
          regulation, co-expression across SGD expression datasets, paralogs, and shared specific terms: GO terms
          (at most 100 genes, 2+ shared), complexes, pathways, mutant phenotypes (at most 100 genes, 2+ shared, not
          normal), human diseases, InterPro domains (at most 50 genes) and primary-literature papers (at most 20 genes).
          Line width shows the amount of evidence; larger circles have more connections. With{' '}
          <i>Show shared terms as nodes</i>, the shared terms are drawn as boxes linked to their genes instead.
        </p>
        {this.renderControls()}
        {this.state.error ? <div className="alert-box alert">{this.state.error}</div> : null}
        {highlight ? (
          <p>
            <span style={{ borderBottom: '3px solid ' + HIGHLIGHT_COLOR }}>
              Highlighted: genes of {highlight.label}
            </span>{' '}
            <a onClick={this.props.onClearHighlight}>clear</a>
          </p>
        ) : null}
        {this.renderInfo()}
        <div style={{ position: 'relative' }}>
          <div
            ref={(el) => (this.container = el)}
            style={{
              height: '600px',
              border: '1px solid #ddd',
              background: '#fff',
              opacity: this.state.pending ? 0.4 : 1,
            }}
          />
          {this.state.pending ? (
            <div style={{ position: 'absolute', top: '45%', width: '100%', textAlign: 'center' }}>Loading network…</div>
          ) : null}
        </div>
        {data ? (
          <div style={{ marginTop: '0.75rem' }}>
            <button
              className="button tiny radius"
              style={{ marginBottom: 0, marginRight: '0.5rem' }}
              onClick={this.downloadPng}
            >
              Download image (PNG)
            </button>
            <button
              className="button tiny radius"
              style={{ marginBottom: 0, marginRight: '0.5rem' }}
              onClick={this.downloadEdges}
            >
              Download connections (TSV)
            </button>
            {this.props.onAnalyzeGenes ? (
              <button
                className="button tiny radius secondary"
                style={{ marginBottom: 0, border: '1px solid #bbb' }}
                title="Replace the gene list with the genes shown in the network and analyze them"
                onClick={this.analyzeNetworkGenes}
              >
                Analyze the {this.visibleNodes().filter((n) => !isTerm(n)).length.toLocaleString()} genes in this
                network
              </button>
            ) : null}
            <p style={{ marginTop: '0.5rem' }}>
              <small>
                The connections file opens in Cytoscape desktop (File → Import → Network from File). Co-expression is
                computed for lists of up to 500 genes; large networks are cut to the strongest 2,000 connections.
              </small>
            </p>
          </div>
        ) : null}
      </div>
    );
  },
});

export default NetworkGraph;
