window.addEventListener('load',function(){

	var list = document.querySelector(".project-list");
	var form = document.querySelector(".contact-form");
	// The message and case-study layouts load this script too, without either element.
	if (!list || !form) return;
	var previews = list.querySelectorAll(".preview");
	var didScroll = false;

	// A note goes to Kevin through the sender on kevinhg.com. It only says thanks once the note is safe.
	// Until then the words stay in the form, and if it doesn't go, his address is there with the note already written in it.
	// The form's own mailto action is the fallback when this script doesn't run.
	var SENDER = 'https://kevinhg.com/api/contact/send';
	var ticket = '', asked = null, lastNote = '', noteId = '', sending = false;

	var said = document.createElement('p');
	said.setAttribute('role', 'status');
	said.style.cssText = 'text-align:center;font-weight:lighter';
	form.appendChild(said);

	// Nobody can change a note while it's being sent, or the change would be cleared along with it.
	function hold(on) {
	  form.querySelectorAll('input:not([type=submit]), textarea').forEach(function(box) { box.readOnly = on; });
	}

	function say(words, link) {
	  said.style.marginTop = '1.25rem';
	  said.textContent = words;
	  if (link) {
	    var a = document.createElement('a');
	    a.className = 'cta';
	    a.href = link;
	    a.textContent = 'kevin@trimm.co';
	    said.appendChild(a);
	  }
	  said.scrollIntoView({ block: 'nearest' });
	}

	// The sender wants to know that somebody opened the form a moment ago, so ask as soon as they touch it.
	function ask() {
	  if (!asked) asked = fetch(SENDER, { cache: 'no-store', signal: AbortSignal.timeout(12000) })
	    .then(function(r) { return r.json(); })
	    .then(function(a) { ticket = a.ticket || ''; if (!ticket) asked = null; })
	    .catch(function() { asked = null; });
	  return asked;
	}
	form.addEventListener('focusin', ask, { once: true });

	async function send(note) {
	  await ask();
	  for (var tries = 0; tries < 3; tries++) {
	    var r = await fetch(SENDER, {
	      method: 'POST',
	      headers: { 'content-type': 'application/json' },
	      body: JSON.stringify(Object.assign({ ticket: ticket }, note)),
	      signal: AbortSignal.timeout(34000)
	    });
	    var a = await r.json();
	    if (r.ok && a.ok === true) return true;
	    if (a.why !== 'again' || !a.ticket) return false;
	    ticket = a.ticket; // an old ticket, or one from this very moment: wait and use the new one
	    await new Promise(function(done) { setTimeout(done, 1700); });
	  }
	  return false;
	}

	form.addEventListener('submit', async function(event) {
	  event.preventDefault();
	  if (sending) return;
	  var field = function(id) { return form.querySelector('#' + id).value.trim(); };
	  var note = { page: '/', message: field('info'), name: field('name'), phone: field('phone'), email: field('email') };
	  if (!note.message) { // only spaces
	    form.querySelector('#info').value = '';
	    form.reportValidity();
	    return;
	  }
	  // The same words keep their number, so trying again never sends them twice.
	  if (JSON.stringify(note) !== lastNote) {
	    lastNote = JSON.stringify(note);
	    noteId = Array.from(crypto.getRandomValues(new Uint8Array(12)), function(b) { return b.toString(16).padStart(2, '0'); }).join('');
	  }
	  sending = true;
	  hold(true);
	  say('On its way\u2026');
	  var ok = await send(Object.assign({ id: noteId }, note)).catch(function() { return false; });
	  sending = false;
	  hold(false);
	  if (ok) {
	    lastNote = '';
	    form.reset();
	    say('Thanks so much for contacting us!');
	    return;
	  }
	  var from = [note.name, note.phone, note.email].filter(Boolean).join('\n'); // no blank line for a skipped box
	  say('That didn\u2019t go through. Your words are still here, so try again, or email us: ', 'mailto:kevin@trimm.co'
	    + '?subject=' + encodeURIComponent('Hello from trimm.co')
	    + '&body=' + encodeURIComponent((note.message + '\n\n' + from).trim().replace(/\n/g, '\r\n'))); // RFC 6068 wants CRLF
	});

	function checkScroll() {
	    didScroll = true;
	}

	setInterval(function() {
	    if(didScroll) {
	        didScroll = false;
	        for (var i = 0; i < previews.length; i++) {
				var bounds = previews[i].getBoundingClientRect();
				if(isInViewport(bounds)){
					previews[i].classList.add("-in-focus");
				}
                else{
					previews[i].classList.remove("-in-focus");
				}
			}
	    }
	}, 200);

	function isInViewport(e){
		var offset = window.pageYOffset;
		return offset > (e.top + offset) - (window.innerHeight * .1)
            && offset < (e.bottom + offset) - (window.innerHeight * .5);
	}

	window.addEventListener('scroll', checkScroll);

});
