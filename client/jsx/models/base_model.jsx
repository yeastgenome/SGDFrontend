'use strict';

var $ = require('jquery');

var FETCH_TIMEOUT_MS = 45000;
var FETCH_RETRIES = 1;

/*
	Base model is an ES6 class that provides a backbone like utility for fetching data from an external API.
*/
module.exports = class BaseModel {
  constructor(options) {
    this.url = options.url;
    // optional second source, used when this.url fails (e.g. a precomputed file that is missing)
    this.fallbackUrl = options.fallbackUrl || null;
  }

  /*
		GET JSON from this.url, then format the response with this.parse.
		A request that fails or takes longer than FETCH_TIMEOUT_MS is retried
		FETCH_RETRIES times; after that the callback gets the error, so views
		can show a message instead of a loader that never stops. With a
		fallbackUrl, a failed this.url goes straight to the fallback, which
		gets the retries. An empty object ({}) is reported as an error with
		err.noData = true, since there is nothing to parse.
	*/
  // callback(err, response)
  fetch(callback) {
    var urls = this.fallbackUrl ? [this.url, this.fallbackUrl] : [this.url];
    var attempt = (i, retriesLeft) => {
      $.ajax({ url: urls[i], dataType: 'json', timeout: FETCH_TIMEOUT_MS })
        .done((data) => {
          if ($.isPlainObject(data) && $.isEmptyObject(data)) {
            var noDataError = new Error('no data');
            noDataError.noData = true;
            callback(noDataError, null);
            return;
          }
          var _formattedData;
          try {
            _formattedData = this.parse(data);
          } catch (e) {
            callback(e, null);
            return;
          }
          this.attributes = _formattedData;
          callback(null, _formattedData);
        })
        .fail((xhr, textStatus, errorThrown) => {
          if (retriesLeft > 0) {
            attempt(i, retriesLeft - 1);
          } else if (i + 1 < urls.length) {
            attempt(i + 1, FETCH_RETRIES);
          } else {
            callback(new Error(errorThrown || textStatus || 'request failed'), null);
          }
        });
    };
    attempt(0, urls.length > 1 ? 0 : FETCH_RETRIES);
  }

  /*
		Any transformations on the response should be overwritten in this method.
	*/
  parse(response) {
    return response;
  }
};
