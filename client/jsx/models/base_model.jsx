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
  }

  /*
		GET JSON from this.url, then format the response with this.parse.
		A request that fails or takes longer than FETCH_TIMEOUT_MS is retried
		FETCH_RETRIES times; after that the callback gets the error, so views
		can show a message instead of a loader that never stops.
	*/
  // callback(err, response)
  fetch(callback) {
    var attempt = (retriesLeft) => {
      $.ajax({ url: this.url, dataType: 'json', timeout: FETCH_TIMEOUT_MS })
        .done((data) => {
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
            attempt(retriesLeft - 1);
          } else {
            callback(new Error(errorThrown || textStatus || 'request failed'), null);
          }
        });
    };
    attempt(FETCH_RETRIES);
  }

  /*
		Any transformations on the response should be overwritten in this method.
	*/
  parse(response) {
    return response;
  }
};
