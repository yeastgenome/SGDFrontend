# some logic (NOT all) has been moved to views to be more 'pyramid-y'
from pyramid.response import Response
from pyramid.view import view_config
from pyramid.renderers import render_to_response
from pyramid.httpexceptions import HTTPFound, HTTPNotFound, HTTPInternalServerError, HTTPMovedPermanently
# from src.sgd.frontend import config
from src.sgd.frontend.yeastgenome.views.cms_helpers import BLOG_BASE_URL, BLOG_PAGE_SIZE, \
    add_simple_date_to_post, get_wp_categories, get_archive_years, get_meetings, \
    get_recent_blog_posts, get_recent_posts_from_discourse, wp_categories
import urllib.request, urllib.parse, urllib.error
import datetime
import json
import re
import requests
import os
import time

SEARCH_URL = os.environ['BACKEND_URL'] + '/get_search_results'
# (connect, read) seconds for server-side backend fetches on object pages.
# Without a timeout a wedged backend holds a frontend thread indefinitely, and
# with only a few dozen threads the whole site stalls behind it.
BACKEND_TIMEOUT = (5, float(os.getenv('BACKEND_READ_TIMEOUT', '30')))
TEMPLATE_ROOT = 'src:sgd/frontend/yeastgenome/static/templates/'
ENV = os.getenv('ENV', 'dev')

@view_config(route_name='healthcheck')
def healthcheck(request):
    return Response(body='sgd ok', content_type='text/plain', charset='utf-8')

@view_config(route_name='redirect_no_overview')
@view_config(route_name='redirect_no_overview_long')
def redirect_no_overview(request):
    new_url = request.path.replace('/overview', '')
    return HTTPMovedPermanently(get_https_url(new_url, request))

# render_to_response builds a new response (Pyramid >= 1.6), so the status has
# to be set on the returned response; setting request.response.status first is
# silently ignored and the page goes out as a 200.
@view_config(context=HTTPNotFound)
def not_found(request):
    response = render_to_response(TEMPLATE_ROOT + 'lost.jinja2', {}, request=request)
    response.status = 404
    return response

@view_config(context=HTTPInternalServerError)
#def error(self, request):
def error(request):
    response = render_to_response(TEMPLATE_ROOT + 'error.jinja2', {}, request=request)
    response.status = 500
    return response

class BackendUnavailable(Exception):
    pass

@view_config(context=BackendUnavailable)
def backend_unavailable(exc, request):
    # A backend outage is not a missing page: answer 503 with the generic error
    # page instead of 404 "Page Not Found", so users retry and crawlers don't
    # drop the URL.
    response = render_to_response(TEMPLATE_ROOT + 'error.jinja2', {}, request=request)
    response.status = 503
    response.headers['Retry-After'] = '60'
    return response

# SGD BLAST moved to Alliance BLAST; the release-specific URLs change with each
# genome release, so redirect with 302 rather than 301
ALLIANCE_BLAST_URL = 'https://www.alliancegenome.org/blast/SGD/R64-5-1m/'
ALLIANCE_FUNGAL_BLAST_URL = 'https://www.alliancegenome.org/blast/SGD/R64-5-1f/'


def alliance_blast_redirect(request, base_url):
    # carry the gene prefill (?name=X[&type=protein|genomic]); other old parameters have no Alliance equivalent
    params = [(key, request.params[key]) for key in ('name', 'type') if request.params.get(key)]
    return HTTPFound(base_url + ('?' + urllib.parse.urlencode(params) if params else ''))


@view_config(route_name='blast_fungal')
def blast_fungal(request):
    return alliance_blast_redirect(request, ALLIANCE_FUNGAL_BLAST_URL)

@view_config(route_name='blog_archive')
@view_config(route_name='blog_category')
@view_config(route_name='blog_tag')
@view_config(route_name='blog_index')
def blog_list(request):
    url_params = request.matchdict
    page = request.params.get('page')
    if page is None:
        page = 1
    else:
        page = int(page)
    next_url = request.path + '?page=' + str(page + 1)
    offset = str((page - 1) * BLOG_PAGE_SIZE)
    offset_expression = 'offset=' + offset + '&' + 'number=' + str(BLOG_PAGE_SIZE)
    if 'category' in url_params:
        url_suffix = '?category=' + url_params['category'] + '&' + offset_expression
    elif 'tag' in url_params:
        url_suffix = '?tag=' + url_params['tag'] + '&' + offset_expression
    elif 'year' in url_params:
        year = url_params['year']
        start_date = year + '-01-01'
        end_date = year + '-12-31'
        url_suffix = '?before=' + end_date + '&after=' + start_date + '&' + offset_expression
    else:
        url_suffix = '?' + offset_expression
    wp_url = BLOG_BASE_URL + url_suffix
    response = requests.get(wp_url)
    posts = json.loads(response.text)['posts']
    for post in posts:
        post = add_simple_date_to_post(post)
    return render_to_response(TEMPLATE_ROOT + 'blog_list.jinja2', { 'posts': posts, 'categories': get_wp_categories(), 'next_url': next_url, 'years': get_archive_years() }, request=request)

@view_config(route_name='blog_post')
#def blog_post(self, request):
def blog_post(request): 
    slug = request.matchdict['slug']
    wp_url = BLOG_BASE_URL + '/slug:' + slug
    response = requests.get(wp_url)
    if response.status_code == 404:
        return not_found(request)
    post = add_simple_date_to_post(json.loads(response.text))
    return render_to_response(TEMPLATE_ROOT + 'blog_post.jinja2', { 'post': post, 'categories': get_wp_categories(), 'years': get_archive_years() }, request=request)

@view_config(route_name='blast_sgd')
def blast_sgd(request):
    return alliance_blast_redirect(request, ALLIANCE_BLAST_URL)

@view_config(route_name='patmatch')
def patmatch(request):
    return render_to_response(TEMPLATE_ROOT + 'patmatch.jinja2', {}, request=request)

@view_config(route_name='restrictionmapper')
def restrictionmapper(request):
    return render_to_response(TEMPLATE_ROOT + 'restrictionMapper.jinja2', {}, request=request)


@view_config(route_name='seq_tools')
def seq_tools(request):
    return render_to_response(TEMPLATE_ROOT + 'seqTools.jinja2', {}, request=request)

@view_config(route_name='gotermfinder')
def gotermfinder(request):
    return render_to_response(TEMPLATE_ROOT + 'goTermFinder.jinja2', {}, request=request)

@view_config(route_name='goslimmapper')
def goslimmapper(request):
    return render_to_response(TEMPLATE_ROOT + 'goSlimMapper.jinja2', {}, request=request)

@view_config(route_name='strain_alignment')
def strain_alignment(request):
    return render_to_response(TEMPLATE_ROOT + 'strainAlignment.jinja2', {}, request=request)

@view_config(route_name='all_strain_alignment')
def all_strain_alignment(request):
    return render_to_response(TEMPLATE_ROOT + 'allStrainAlignment.jinja2', {}, request=request)

@view_config(route_name='api_portal')
def api_portal(request):
    return render_to_response(
        TEMPLATE_ROOT + 'swagger.jinja2', {}, request=request)


@view_config(route_name='colleague_show')
def colleague_show(request):
    return render_to_response(TEMPLATE_ROOT + 'misc.jinja2', {}, request=request)


@view_config(route_name='downloads')
def downloads_tree(request):
    return render_to_response(
        TEMPLATE_ROOT + 'downloads.jinja2', {}, request=request)
'''
@view_config(route_name='new_colleague')
def new_colleague(request):
    return render_to_response(TEMPLATE_ROOT + 'new_colleague.jinja2', {}, request=request)
'''


@view_config(route_name='interaction_search')
def interaction_search(request):
    return render_to_response(TEMPLATE_ROOT + 'interaction_search.jinja2', {}, request=request)

@view_config(route_name='download_list')
def download_list(request):
    date = datetime.datetime.now().strftime("%m/%d/%Y")
    query = request.params.get('query')
    url = request.params.get('url')
    description = '!Search results for "' + query + '"\n!Date: ' + date + '\n' + "!From: Saccharomyces Genome Database (SGD) \n!URL: http://yeastgenome.org" + url +  "\n!Contact Email: sgd-helpdesk@lists.stanford.edu \n!Funding: NHGRI at US NIH, grant number 5-U41-HG001315 \n!"
    response_text = description + '\n\n'
    loci_list = json.loads(request.params.get('bioent_ids'))
    for locus_name in loci_list:
        response_text += (locus_name + '\n')
    return Response(body=response_text, content_type='text/plain', charset='utf-8', content_disposition='attachment; filename=search_results.txt')

@view_config(route_name='references_this_week')
def references_this_week(request):
    backend_url = os.environ['BACKEND_URL'] + '/references/this_week'
    backend_response = backend_get(backend_url)
    if backend_response.status_code != 200:
        return not_found(request)
    obj = json.loads(backend_response.text)
    ref_objs = {
        "references": obj['references'],
        "references_js": json.dumps(obj['references'])
    }
    return render_to_response(TEMPLATE_ROOT + 'references_this_week.jinja2', ref_objs, request=request)

@view_config(route_name='get_references')
def get_references(request):
    # References for a list of PubMed IDs, e.g. /reference/getReferences?id=123,456
    pmids = request.params.get('id', '') or ''
    backend_url = os.environ['BACKEND_URL'] + '/references/by_pmids?pmids=' + urllib.parse.quote(pmids)
    backend_response = backend_get(backend_url)
    if backend_response.status_code != 200:
        return not_found(request)
    obj = json.loads(backend_response.text)
    ref_objs = {
        "references": obj['references'],
        "references_js": json.dumps(obj['references'])
    }
    return render_to_response(TEMPLATE_ROOT + 'reference_get_references.jinja2', ref_objs, request=request)

def _recent_days_param(request, default=30):
    # Sanitize ?days to a plain int string before forwarding to the backend.
    try:
        return str(int(request.params.get('days', default)))
    except (TypeError, ValueError):
        return str(default)

@view_config(route_name='phenotypes_this_week')
def phenotypes_this_week(request):
    days = _recent_days_param(request)
    backend_url = os.environ['BACKEND_URL'] + '/phenotypes/this_week?days=' + days
    backend_response = backend_get(backend_url)
    if backend_response.status_code != 200:
        return not_found(request)
    obj = json.loads(backend_response.text)
    return render_to_response(
        TEMPLATE_ROOT + 'phenotypes_this_week.jinja2',
        {
            'start': obj.get('start'),
            'end': obj.get('end'),
            'phenotypes_js': json.dumps(obj.get('phenotypes', []))
        },
        request=request)

# GO "recently added" surfaces (the /go/recent page and the landing page's
# "What's New" count) show only manually curated annotations over this window.
MANUAL_CURATED = 'manually curated'
RECENT_GO_DAYS = 50

# Backend annotation-extension links for pathways still point at the legacy
# YeastPathways site (pathway.yeastgenome.org/YEAST/new-image?...&object=<ID>).
# Rewrite them to SGD's own /pathway/<ID> pages.
_LEGACY_PATHWAY_LINK = re.compile(
    r'^https?://pathway\.yeastgenome\.org/YEAST/new-image\?.*?[?&]?object=([^&]+)')


def _rewrite_legacy_pathway_links(obj):
    if isinstance(obj, dict):
        link = obj.get('link')
        if isinstance(link, str):
            match = _LEGACY_PATHWAY_LINK.match(link)
            if match:
                obj['link'] = '/pathway/' + match.group(1)
        for value in obj.values():
            _rewrite_legacy_pathway_links(value)
    elif isinstance(obj, list):
        for value in obj:
            _rewrite_legacy_pathway_links(value)


def _go_this_week_url(days):
    # Ask the backend for manually curated GO annotations only, so we never
    # transfer the much larger computational set (see the go/this_week
    # annotation_type filter in SGDBackend-Nex2).
    return (os.environ['BACKEND_URL'] + '/go/this_week?days=' + str(days) +
            '&annotation_type=' + urllib.parse.quote(MANUAL_CURATED))


# Cache the landing page's manually-curated GO count so we hit the backend at
# most once per hour instead of on every landing-page load.
_recent_go_count_cache = {'count': None, 'ts': 0.0}
_RECENT_GO_COUNT_TTL = 3600  # seconds


def _manually_curated_go_count():
    now = time.time()
    cache = _recent_go_count_cache
    if cache['count'] is not None and (now - cache['ts']) < _RECENT_GO_COUNT_TTL:
        return cache['count']
    try:
        annos = backend_get_json(_go_this_week_url(RECENT_GO_DAYS)).get('go_annotations', [])
        count = len(annos)
    except Exception:
        # On failure, keep serving the last known count (if any).
        return cache['count']
    cache['count'] = count
    cache['ts'] = now
    return count


@view_config(route_name='gos_this_week')
def gos_this_week(request):
    days = _recent_days_param(request, RECENT_GO_DAYS)
    backend_response = backend_get(_go_this_week_url(days))
    if backend_response.status_code != 200:
        return not_found(request)
    obj = json.loads(backend_response.text)
    # Backend already filtered to manually curated; computational (and any
    # high-throughput) annotations may be surfaced in a separate table later.
    go_annotations = obj.get('go_annotations', [])
    _rewrite_legacy_pathway_links(go_annotations)
    return render_to_response(
        TEMPLATE_ROOT + 'gos_this_week.jinja2',
        {
            'start': obj.get('start'),
            'end': obj.get('end'),
            'go_annotations_js': json.dumps(go_annotations)
        },
        request=request)


@view_config(route_name='recent_updates')
def recent_updates(request):
    # Proxy the backend recent-updates summary, but override the GO count so the
    # landing "What's New" panel matches /go/recent (manually curated only, over
    # RECENT_GO_DAYS). The backend count includes all annotation types. The
    # longer GO window is explained by the panel footnote, so the label itself
    # stays clean (no per-line "(last N days)" suffix).
    backend_response = backend_get(os.environ['BACKEND_URL'] + '/recent_updates')
    if backend_response.status_code != 200:
        return not_found(request)
    obj = json.loads(backend_response.text)
    mc_count = _manually_curated_go_count()
    if mc_count is not None:
        for c in obj.get('counts', []):
            if c.get('category') == 'go':
                c['count'] = mc_count
                c['label'] = 'new GO annotations'
    return Response(body=json.dumps(obj), content_type='application/json', charset='UTF-8')

@view_config(route_name='alleles_this_week')
def alleles_this_week(request):
    backend_url = os.environ['BACKEND_URL'] + '/alleles/this_week'
    backend_response = backend_get(backend_url)
    if backend_response.status_code != 200:
        return not_found(request)
    obj = json.loads(backend_response.text)
    return render_to_response(
        TEMPLATE_ROOT + 'alleles_this_week.jinja2',
        {
            'start': obj.get('start'),
            'end': obj.get('end'),
            'alleles_js': json.dumps(obj.get('alleles', []))
        },
        request=request)

@view_config(route_name='reference')
def reference(request):
    ref_id = request.matchdict['identifier']
    ref_obj = get_obj(ref_id, 'reference')
    if ref_obj is None:
        return not_found(request)
    return render_to_response(TEMPLATE_ROOT + 'reference.jinja2', ref_obj, request=request)

@view_config(route_name='phenotype')
def phenotype(request):
    pheno_id = request.matchdict['identifier']
    pheno_obj = get_obj(pheno_id, 'phenotype')
    if pheno_obj is None:
        return not_found(request)
    return render_to_response(TEMPLATE_ROOT + 'phenotype.jinja2', pheno_obj, request=request)

@view_config(route_name='complex')
def complex(request):
    # The Summary tab now serves the New Summary page (redmine 6635); the
    # standalone /complex/{id}/new_summary route still renders the same template.
    complexAC = request.matchdict['identifier']
    complex_obj = get_complex_obj(complexAC, 'summary')
    if complex_obj is None:
        return not_found(request)
    return render_to_response(TEMPLATE_ROOT + 'complex_new_summary.jinja2', complex_obj, request=request)

@view_config(route_name='complex_literature_details')
def complex_literature_details(request):
    complexAC = request.matchdict['identifier']
    complex_obj = get_complex_obj(complexAC, 'literature')
    if complex_obj is None:
        return not_found(request)
    return render_to_response(TEMPLATE_ROOT + 'complex_literature.jinja2', complex_obj, request=request)

@view_config(route_name='complex_go_details')
def complex_go_details(request):
    complexAC = request.matchdict['identifier']
    complex_obj = get_complex_obj(complexAC, 'go')
    if complex_obj is None:
        return not_found(request)
    return render_to_response(TEMPLATE_ROOT + 'complex_go.jinja2', complex_obj, request=request)

@view_config(route_name='complex_new_summary_details')
def complex_new_summary_details(request):
    # Experimental "New Summary" tab (redmine 6635); reuses the summary backend
    # endpoint and reworks the two diagrams client-side.
    complexAC = request.matchdict['identifier']
    complex_obj = get_complex_obj(complexAC, 'summary')
    if complex_obj is None:
        return not_found(request)
    return render_to_response(TEMPLATE_ROOT + 'complex_new_summary.jinja2', complex_obj, request=request)

@view_config(route_name='allele')
def allele(request):
    alleleName = request.matchdict['identifier']
    allele_obj = get_obj(alleleName, 'allele')
    if allele_obj is None:
        return not_found(request)
    return render_to_response(TEMPLATE_ROOT + 'allele.jinja2', allele_obj, request=request)

@view_config(route_name='allele_literature_details')
def allele_literature_details(request):
    alleleName = request.matchdict['identifier']
    allele_obj = get_obj(alleleName, 'allele')
    if allele_obj is None:
        return not_found(request)
    return render_to_response(TEMPLATE_ROOT + 'allele_literature.jinja2', allele_obj, request=request)

def get_pathway_obj(identifier, tab):
    # Per-tab fetch from the backend (/pathway/{id}/{summary,literature}); the
    # whole payload is embedded as pathway_js and consumed client-side.
    obj = fetch_backend_obj(
        lambda candidate: os.environ['BACKEND_URL'] + '/pathway/' + candidate + '/' + tab,
        identifier)
    if obj is None:
        return None
    return {
        'pathway': obj,
        'pathway_js': json.dumps(obj)
    }

@view_config(route_name='pathway')
def pathway(request):
    identifier = request.matchdict['identifier']
    pathway_obj = get_pathway_obj(identifier, 'summary')
    if pathway_obj is None:
        return not_found(request)
    return render_to_response(TEMPLATE_ROOT + 'pathway.jinja2', pathway_obj, request=request)

@view_config(route_name='pathway_literature_details')
def pathway_literature_details(request):
    identifier = request.matchdict['identifier']
    pathway_obj = get_pathway_obj(identifier, 'literature')
    if pathway_obj is None:
        return not_found(request)
    return render_to_response(TEMPLATE_ROOT + 'pathway_literature.jinja2', pathway_obj, request=request)

# If is_quick, try to redirect to gene page.  If not, or no suitable response, then just show results in script tag and let client js do the rest.
@view_config(route_name='search')
def search(request):
    # get limit, default to 25
    limit = '25' if request.params.get('page_size') is None else request.params.get('page_size')
    # get search results
    search_url = SEARCH_URL + '?' + request.query_string + '&limit=' + limit
    json_results = backend_get(search_url).text
    # if param is_quick = true, try to do some redirecting
    if request.params.get('is_quick') == 'true':
        query = request.params.get('q', '').lower()
        parsed_results = json.loads(json_results)['results']
        # if query ends in "p", try to search for protein page by executing a second search without the "p"
        if query.endswith('p'):
            temp_query = query[:-1]
            temp_query_url = SEARCH_URL + '?q=' + temp_query
            temp_json_results = backend_get(temp_query_url).text
            temp_parsed_results = json.loads(temp_json_results)['results']
            redirect_url = get_redirect_url_from_results(temp_parsed_results)
            if redirect_url:
                protein_url = redirect_url = redirect_url + '/protein'
                return HTTPFound(get_https_url(protein_url, request))
        # no protein search or no protein page redirect applicable
        redirect_url  = get_redirect_url_from_results(parsed_results)
        if redirect_url:
            return HTTPFound(get_https_url(redirect_url, request))
    # if wrapped, or page > 0, just make bootstrapped results None to avoid pagination logic in python and fetch on client
    page = 0 if request.params.get('page') is None else int(request.params.get('page'))
    if request.params.get('wrapResults') == 'true' or page > 0:
        json_results = 'false'
    # otherwise, render results page and put results in script tag
    return render_to_response(TEMPLATE_ROOT + 'search.jinja2', { 'bootstrapped_search_results_json': json_results }, request=request)

@view_config(route_name='snapshot')
def snapshot(request):
    return render_to_response(TEMPLATE_ROOT + 'snapshot.jinja2', {}, request=request)

@view_config(route_name='style_guide')
def style_guide(request):
    return render_to_response(TEMPLATE_ROOT + 'style_guide.jinja2', {}, request=request)

@view_config(route_name='suggestion')
def suggestion(request):
    return render_to_response(TEMPLATE_ROOT + 'suggestion.jinja2', {}, request=request)

@view_config(route_name='variant_viewer')
def variant_viewer(request):
    return render_to_response(TEMPLATE_ROOT + 'variant_viewer.jinja2', {}, request=request)

@view_config(route_name='new_gene_name_reservation')
def new_gene_name_reservation(request):
    ci_base = os.environ['CURATE_SERVER']

    return render_to_response(
        TEMPLATE_ROOT + 'iframe.jinja2', {
            'ci_url': 'new_reservation',
            'ci_base': ci_base,
            'title': 'New Gene Name Reservation'
        },
        request=request)


@view_config(route_name='new_colleague')
def new_colleague(request):
    ci_base = os.environ['CURATE_SERVER']

    return render_to_response(
        TEMPLATE_ROOT + 'iframe.jinja2', {
            'ci_url': 'new_colleague',
            'ci_base': ci_base,
            't': 'Colleague'
            }, request=request)


@view_config(route_name='submit_data')
def submit_data(request):
    ci_base = os.environ['CURATE_SERVER']

    return render_to_response(
        TEMPLATE_ROOT + 'iframe_small.jinja2', {
            'ci_url': 'submit_data',
            'ci_base': ci_base,
            'title': 'Submit Data to SGD'
            }, request=request)

@view_config(route_name='primer3')
def primer3(request):
    return render_to_response(TEMPLATE_ROOT + 'primer3.jinja2', {}, request=request)

@view_config(route_name='gene_list_analysis')
def gene_list_analysis(request):
    return render_to_response(TEMPLATE_ROOT + 'gene_list_analysis.jinja2', {}, request=request)

@view_config(route_name='home')
def home(request):
    blog_posts = get_recent_blog_posts()
    discourse_posts = get_recent_posts_from_discourse()
    meetings = get_meetings()
    return render_to_response(TEMPLATE_ROOT + 'homepage.jinja2', { 'meetings': meetings, 'blog_posts': blog_posts, 'discourse_posts': discourse_posts }, request=request)

# # example
# @view_config(route_name='example')
# def example(request):
#     return render_to_response(TEMPLATE_ROOT + 'example.jinja2', {}, request=request)

def identifier_candidates(identifier):
    # SGDIDs (S000XXXXXX) may appear in page URLs with or without the 'SGD:'
    # prefix, and backend endpoints disagree on which spelling they resolve
    # (e.g. /allele resolves 'SGD:S000342632' but not the bare SGDID, while
    # /locus and /reference are the opposite), so the fetch helpers retry an
    # SGDID with the alternate spelling when the first lookup misses. This
    # applies ONLY to SGDIDs — other identifiers (gene names, CPX complex
    # accessions, BioCyc pathway ids) are passed through untouched.
    sgdid_pattern = r'^S[0-9]{9}$'
    candidates = [identifier]
    if identifier.upper().startswith('SGD:'):
        bare_id = identifier[len('SGD:'):]
        if re.match(sgdid_pattern, bare_id, re.IGNORECASE):
            candidates.append(bare_id)
    elif re.match(sgdid_pattern, identifier, re.IGNORECASE):
        candidates.append('SGD:' + identifier)
    return candidates

def backend_get(url):
    # GET a backend URL with a timeout; a timeout, connection error or 5xx
    # raises BackendUnavailable (rendered as a 503 error page).
    try:
        response = requests.get(url, timeout=BACKEND_TIMEOUT)
    except requests.exceptions.RequestException as e:
        raise BackendUnavailable(str(e))
    if response.status_code >= 500:
        raise BackendUnavailable('%s returned %s' % (url, response.status_code))
    return response

def backend_get_json(url):
    # A 200 with a non-JSON body (e.g. an empty reply from a dying node) is a
    # backend failure too.
    try:
        return json.loads(backend_get(url).text)
    except ValueError as e:
        raise BackendUnavailable('%s returned invalid JSON: %s' % (url, e))

def fetch_backend_obj(url_for_candidate, identifier):
    # Some backend endpoints (complex, pathway) return 200 with an empty body
    # for unknown identifiers, so an empty payload counts as a miss too.
    # Only a 4xx miss tries the next candidate; a backend failure raises
    # BackendUnavailable straight away rather than retrying the alternate
    # spelling (which doubles the load on an already overloaded backend).
    for candidate in identifier_candidates(identifier):
        url = url_for_candidate(candidate)
        backend_response = backend_get(url)
        if backend_response.status_code != 200:
            continue
        try:
            obj = json.loads(backend_response.text)
        except ValueError as e:
            raise BackendUnavailable('%s returned invalid JSON: %s' % (url, e))
        if not obj:
            continue
        return obj
    return None

def get_obj(identifier, obj_type):
    obj = fetch_backend_obj(
        lambda candidate: os.environ['BACKEND_URL'] + '/' + obj_type + '/' + candidate,
        identifier)
    if obj is None:
        return None
    return {
        obj_type: obj,
        obj_type + '_js': json.dumps(obj)
    }

def get_complex_obj(identifier, tab):
    # Fetch only the data the given Complex page tab renders (backend routes
    # /complex/{id}/{summary,go,literature}). The whole payload is embedded in
    # the page as complex_js and consumed client-side, so each tab avoids
    # computing (and shipping) the other tabs' data.
    obj = fetch_backend_obj(
        lambda candidate: os.environ['BACKEND_URL'] + '/complex/' + candidate + '/' + tab,
        identifier)
    if obj is None:
        return None
    return {
        'complex': obj,
        'complex_js': json.dumps(obj)
    }

# helper method that gogoes through responses, and returns a redirect URL if is_quick is true for just 1, otherwise returns false
def get_redirect_url_from_results(results):
    quick_results = [x for x in results if x.get('is_quick')]
    if len(quick_results) == 1:
        return quick_results[0]['href']
    return False

# needed to force https redirects on reverse proxy LB
def get_https_url(url, request):
    host = ''
    if ENV == 'dev':
        host = request.host_url.replace(':8080', '')
    else:
        host = request.host_url.replace('http', 'https').replace(':8080', '')
    return host + url


@view_config(route_name='api_doc')
def api_doc(request):

    return render_to_response(TEMPLATE_ROOT + 'sgd_redoc.jinja2', {}, request=request)


RNACENTRAL_2D_URL = 'https://rnacentral.org/api/v1/rna/{urs}/2d/'
RNACENTRAL_URS_RE = re.compile(r'^URS[0-9A-F]{10}$')
RNACENTRAL_2D_HIT_TTL = 24 * 60 * 60
RNACENTRAL_2D_MISS_TTL = 10 * 60
_rnacentral_2d_cache = {}


@view_config(route_name='rnacentral_2d_svg')
def rnacentral_2d_svg(request):
    # Same-origin proxy for the R2DT secondary-structure SVG that RNAcentral
    # serves for a URS id. The r2dt-web widget on the locus sequence tab loads
    # the structure with fetch(), and rnacentral.org only sends CORS headers to
    # its own origins, so a direct browser request from yeastgenome.org is
    # blocked (the LSP thumbnail still works because <img> does not need CORS).
    urs = (request.matchdict.get('urs') or '').upper()
    if not RNACENTRAL_URS_RE.match(urs):
        return HTTPNotFound()
    now = time.time()
    cached = _rnacentral_2d_cache.get(urs)
    if cached and now - cached[0] < (RNACENTRAL_2D_HIT_TTL if cached[1] else RNACENTRAL_2D_MISS_TTL):
        svg = cached[1]
    else:
        svg = None
        try:
            r = requests.get(RNACENTRAL_2D_URL.format(urs=urs), timeout=15)
            if r.status_code == 200:
                svg = (r.json().get('data') or {}).get('layout')
        except (requests.RequestException, ValueError):
            svg = None
        if not svg or not svg.lstrip().startswith('<svg'):
            svg = None
        _rnacentral_2d_cache[urs] = (now, svg)
    if not svg:
        return HTTPNotFound()
    response = Response(body=svg, content_type='image/svg+xml', charset='utf-8')
    response.cache_control.public = True
    response.cache_control.max_age = RNACENTRAL_2D_HIT_TTL
    return response
