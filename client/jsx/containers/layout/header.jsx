import React, { Component } from 'react';

import AppSearchBar from '../app_search_bar.jsx';

class Header extends Component {
  // the page-wide $(document).foundation() in lib/setup runs before React
  // renders this top bar; without its own init, Foundation's resize handler
  // throws "Cannot read properties of undefined (reading 'sticky_class')"
  componentDidMount() {
    $(document).foundation();
  }

  componentDidUpdate() {
    $(document).foundation();
  }

  render() {
    return (
      <header
        id="layout-page-header"
        ref={(wrapper) => (this.wrapper = wrapper)}
      >
        {/* top black section */}
        <div className="hide-for-small">
          <div className="top-header">
            <div>
              {/* put announcements here */}
              <span className="sgd-announcment"></span>
            </div>
            <div className="site-links">
              <a
                target="_blank"
                rel="noopener noreferrer"
                href="https://sites.google.com/view/yeastgenome-help/about"
                className="hide-external-link-icon"
              >
                About
              </a>
              <a href="/blog">Blog</a>
              <a href="http://sgd-archive.yeastgenome.org">Download</a>
              <a href="https://www.yeastgenome.org/search?q=&is_quick=true">
                Explore
              </a>
              <a
                className="hide-external-link-icon"
                target="_blank"
                rel="noopener noreferrer"
                href="https://sites.google.com/view/yeastgenome-help/sgd-general-help"
              >
                Help
              </a>
	      <a href="https://www.alliancegenome.org/bluegenes/alliancemine">
		Get Data
	      </a>
	      <div className="social-media-links no-svg">
                <a
                  href="mailto:sgd-helpdesk@lists.stanford.edu"
                  id="email-header"
                  className="webicon mail small"
                >
                  Email Us
                </a>
		<a
                  href="https://genomic.social/@yeastgenome"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="webicon mastodon small"
                  id="mastodon"
                >
                  Mastodon
                </a>
		<a
                  href="https://bsky.app/profile/yeastgenome.bsky.social"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="webicon bluesky small"
                  id="bluesky"
                >
                  Bluesky
                </a>
                <a
                  href="https://www.facebook.com/yeastgenome"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="webicon facebook small"
                  id="facebook"
                >
                  Facebook
                </a>
                <a
                  href="https://www.linkedin.com/company/saccharomyces-genome-database"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="webicon linkedin small"
                  id="linkedin"
                >
                  Linkedin
                </a>
                <a
                  href="https://www.youtube.com/SaccharomycesGenomeDatabase"
                  target="_blank"
                  rel="noopener noreferrer"
                  id="youtube"
                  className="webicon youtube small"
                >
                  YouTube
                </a>
              </div>
            </div>
          </div>
        </div>
        {/* purple bar */}
        <section>
          <div className="menu-bar-container">
            <a href="/" className="show-for-large-up">
              <div className="logo">
                <span className="logo-label">
                  Saccharomyces Genome Database
                </span>
              </div>
            </a>
            <div className="sgd-menu-divider left show-for-large-up"></div>
            <div className="top-menu-container">{this._renderMenu()}</div>
            <div className="sgd-menu-divider right show-for-large-up"></div>
            <div className="menu-search-container" id="j-search-container">
              <AppSearchBar />
            </div>
          </div>
        </section>
      </header>
    );
  }

  _renderMenu() {
    return (
      <nav className="top-bar" data-topbar role="navigation">
        <ul className="title-area">
          <li className="name">
            <span className="hide-for-large-up">
              <a href="/" className="show-for-medium">
                <div className="logo small-logo">
                  <span className="logo-label">
                    Saccharomyces Genome Database
                  </span>
                </div>
              </a>
              <a href="/" className="show-for-small">
                <div className="logo small-logo">
                  <span className="logo-label">
                    Saccharomyces Genome Database
                  </span>
                </div>
              </a>
            </span>
          </li>
          <li className="toggle-topbar menu-icon">
            <a href="#">
              <span>Menu</span>
            </a>
          </li>
        </ul>
        <section className="top-bar-section">
          <ul className="left">
            <li className="has-dropdown">
              <a href="#">Analyze</a>
              <ul className="dropdown">
                <li>
                  <a
                    className="disabled-header-a"
                    href="https://www.alliancegenome.org/bluegenes/alliancemine/upload/input"
                  >
                    Gene Lists
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="/gene-list-analysis">
                    Gene List Analysis
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="https://www.alliancegenome.org/blast/SGD/R64-5-1m/">
                    BLAST
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="https://www.alliancegenome.org/blast/SGD/R64-5-1f/">
                    Fungal BLAST
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="/goTermFinder">
                    GO Term Finder
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="/goSlimMapper">
                    GO Slim Mapper
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="/nph-patmatch">
                    Pattern Matching
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="/primer3">
                    Design Primers
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="/restrictionMapper">
                    Restriction Site Mapper
                  </a>
                </li>
              </ul>
            </li>
            <li className="has-dropdown">
              <a href="#">Sequence</a>
              <ul className="dropdown">
                <li>
                  <a
                    className="disabled-header-a"
                    href="https://downloads.yeastgenome.org/sequence/"
                  >
                    Download
                  </a>
                </li>
                <li>
                  <a
                    className="disabled-header-a"
                    href="https://jbrowse.yeastgenome.org"
                  >
                    Genome Browser
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="https://www.alliancegenome.org/blast/SGD/R64-5-1m/">
                    BLAST
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="https://www.alliancegenome.org/blast/SGD/R64-5-1f/">
                    Fungal BLAST
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="/seqTools">
                    Gene/Sequence Resources
                  </a>
                </li>
                <li className="has-dropdown">
                  <a href="#">Reference Genome</a>
                  <ul className="dropdown">
                    <li>
                      <a
                        className="disabled-header-a"
                        href="https://downloads.yeastgenome.org/sequence/S288C_reference/genome_releases/"
                      >
                        Download Genome
                      </a>
                    </li>
                    <li>
                      <a className="disabled-header-a" href="/genomesnapshot">
                        Genome Snapshot
                      </a>
                    </li>
                    <li>
                      <a className="disabled-header-a" href="https://sites.google.com/view/yeastgenome-help/historical-data/chromosome-history">
                        Chromosome History
                      </a>
                    </li>
                    <li>
                      <a className="disabled-header-a" href="https://sites.google.com/view/yeastgenome-help/historical-data/systematic-sequencing-table">
                        Systematic Sequencing Table
                      </a>
                    </li>
                    <li>
                      <a className="disabled-header-a" href="https://sites.google.com/view/yeastgenome-help/historical-data/original-sequence-papers">
                        Original Sequence Papers
                      </a>
                    </li>
                  </ul>
                </li>
                <li className="has-dropdown">
                  <a href="#">Strains and Species</a>
                  <ul className="dropdown">
                    <li>
                      <a
                        className="disabled-header-a"
                        href="/variant-viewer#/?_k=3yu0l3"
                      >
                        Variant Viewer
                      </a>
                    </li>
                    <li>
                      <a className="disabled-header-a" href="/showAlignment">
                        Align Strain Sequences
                      </a>
                    </li>
                  </ul>
                </li>
                <li className="has-dropdown">
                  <a href="#">Resources</a>
                  <ul className="dropdown">
                    <li>
                      <a
                        className="disabled-header-a"
                        href="http://www.uniprot.org/"
                      >
                        UniProtKB
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="http://www.ebi.ac.uk/interpro/"
                      >
                        InterPro (EBI)
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="http://www.ncbi.nlm.nih.gov/homologene"
                      >
                        HomoloGene (NCBI)
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="http://wolfe.gen.tcd.ie/ygob/"
                      >
                        YGOB (Trinity College)
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="https://alphafold.ebi.ac.uk/"
                      >
                        AlphaFold
                      </a>
                    </li>
                  </ul>
                </li>
              </ul>
            </li>
            <li className="has-dropdown">
              <a href="#">Function</a>
              <ul className="dropdown">
                <li className="has-dropdown">
                  <a href="#">Gene Ontology</a>
                  <ul className="dropdown">
                    <li>
                      <a className="disabled-header-a" href="/goTermFinder">
                        GO Term Finder
                      </a>
                    </li>
                    <li>
                      <a className="disabled-header-a" href="/goSlimMapper">
                        GO Slim Mapper
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="https://downloads.yeastgenome.org/curation/literature/go_slim_mapping.tab"
                      >
                        GO Slim Mapping File
                      </a>
                    </li>
                  </ul>
                </li>
                <li>
                  <a
                    className="disabled-header-a"
                    href="https://www.alliancegenome.org/spell/sgd/"
                  >
                    Expression
                  </a>
                </li>
                <li>
                  <a
                    className="disabled-header-a"
                    href="https://pathway.yeastgenome.org"
                  >
                    Biochemical Pathways
                  </a>
                </li>
                <li className="has-dropdown">
                  <a href="#">Phenotypes</a>
                  <ul className="dropdown">
                    <li>
                      <a
                        className="disabled-header-a"
                        href="/ontology/phenotype/ypo"
                      >
                        Browse All Phenotypes
                      </a>
                    </li>
                  </ul>
                </li>
                <li>
                  <a className="disabled-header-a" href="/interaction-search">
                    Interactions
                  </a>
                </li>
                <li>
                  <a
                    className="disabled-header-a"
                    href="https://yeastgfp.yeastgenome.org/"
                  >
                    YeastGFP
                  </a>
                </li>
                <li className="has-dropdown">
                  <a href="#">Resources</a>
                  <ul className="dropdown">
                    <li>
                      <a
                        className="disabled-header-a"
                        href="http://www.geneontology.org/"
                      >
                        GO Consortium
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="http://thebiogrid.org/"
                      >
                        BioGRID (U. Toronto)
                      </a>
                    </li>
                  </ul>
                </li>
              </ul>
            </li>
            <li className="has-dropdown">
              <a href="#">Literature</a>
              <ul className="dropdown">
                <li>
                  <a
                    className="disabled-header-a"
                    href="https://www.alliancegenome.org/textpresso/sgd/tpc/search"
                  >
                    Full-text Search
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="/reference/recent">
                    New Yeast Papers
                  </a>
                </li>
                <li>
                  <a
                    className="disabled-header-a"
                    href="http://www.genetics.org/content/yeastbook"
                  >
                    YeastBook
                  </a>
                </li>
                <li className="has-dropdown">
                  <a href="#">Resources</a>
                  <ul className="dropdown">
                    <li>
                      <a
                        className="disabled-header-a"
                        href="http://www.ncbi.nlm.nih.gov/pubmed/"
                      >
                        PubMed (NCBI)
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="http://www.ncbi.nlm.nih.gov/pmc/"
                      >
                        PubMed Central (NCBI)
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="http://scholar.google.com/"
                      >
                        Google Scholar
                      </a>
                    </li>
                  </ul>
                </li>
              </ul>
            </li>
            <li className="has-dropdown">
              <a href="#">Community</a>
              <ul className="dropdown">
                <li className="has-dropdown">
                  <li>
                    <a
                      className="disabled-header-a"
                      href=""
                    >
                      Community Forum
                    </a>
                  </li>
                  <a href="#">Colleague Information</a>
                  <ul className="dropdown">
                    <li>
                      <a
                        className="disabled-header-a"
                        href="/search?category=colleague&page=0"
                      >
                        Find a Colleague
                      </a>
                    </li>
                    <li>
                      <a href="/colleague_update">Add or Update Info</a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="/search?category=colleague&page=0"
                      >
                        Find a Yeast Lab
                      </a>
                    </li>
                  </ul>
                </li>
                <li>
                  <a class="disabled-header-a"
                    href="https://sites.google.com/view/yeastgenome-help/general-science-resources/educational-resources">Education</a>
                </li>
		<li>
		  <a class="disabled-header-a" href="https://community.alliancegenome.org/c/model-organism-yeast/conferences/241">Meetings</a>
                </li>
                <li className="has-dropdown">
                  <a href="#">Nomenclature</a>
                  <ul className="dropdown">
                    <li>
                      <a
                        className="disabled-header-a"
                        href="/reserved_name/new"
                      >
                        Submit a Gene Registration
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        target="_blank"
                        rel="noopener noreferrer"
                        href="https://sites.google.com/view/yeastgenome-help/community-help/gene-registry"
                      >
                        Gene Registry
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        target="_blank"
                        rel="noopener noreferrer"
                        href="https://sites.google.com/view/yeastgenome-help/community-help/nomenclature-conventions"
                      >
                        Nomenclature Conventions
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="/cgi-bin/geneHunter"
                      >
                        Global Gene Hunter
                      </a>
                    </li>
                  </ul>
                </li>
                <li className="has-dropdown">
                  <a href="#">Methods and Reagents</a>
                  <ul className="dropdown">
                    <li>
                      <a
                        className="disabled-header-a"
                        href="https://sites.google.com/view/yeastgenome-help/more-about-yeast/commonly-used-strains"
                      >
                        Strains
                      </a>
                    </li>
                  </ul>
                </li>
                <li className="has-dropdown">
                  <a href="#">Historical Data</a>
                  <ul className="dropdown">
                    <li>
                      <a
                        className="disabled-header-a"
                        href="https://sites.google.com/view/yeastgenome-help/historical-data/physical-and-genetic-maps"
                      >
                        Physical &amp; Genetic Maps
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="https://sites.google.com/view/yeastgenome-help/historical-data/yeast-mortimer-maps"
                      >
                        Genetic Maps
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="https://sites.google.com/view/yeastgenome-help/historical-data/genetic-loci"
                      >
                        Genetic Loci
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="https://sites.google.com/view/yeastgenome-help/historical-data/orf-map-chromosomes"
                      >
                        ORFMap Chromosomes
                      </a>
                    </li>
                    <li>
                      <a
                        className="disabled-header-a"
                        href="https://sites.google.com/view/yeastgenome-help/historical-data"
                      >
                        Sequence
                      </a>
                    </li>
                  </ul>
                </li>
                <li>
                  <a className="disabled-header-a" href="/submitData">
                    Submit Data
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="#">
                    API
                  </a>
                </li>
              </ul>
            </li>
            <li className="has-dropdown" id="info-menu">
              <a href="#">Info &amp; Downloads</a>
              <ul className="dropdown">
                <li>
                  <a
                    className="disabled-header-a"
                    href="https://sites.google.com/view/yeastgenome-help/about"
                  >
                    About
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="/blog">
                    Blog
                  </a>
                </li>
                <li>
                  <a
                    className="disabled-header-a"
                    href="https://downloads.yeastgenome.org"
                  >
                    Downloads
                  </a>
                </li>
                <li>
                  <a className="disabled-header-a" href="/site-map">
                    Site Map
                  </a>
                </li>
                <li>
                  <a
                    className="disabled-header-a"
                    href="https://sites.google.com/view/yeastgenome-help/sgd-general-help"
                  >
                    Help
                  </a>
                </li>
              </ul>
            </li>
          </ul>
        </section>
      </nav>
    );
  }
}

export default Header;
