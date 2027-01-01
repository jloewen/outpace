// The look of the hop and turn helper (meter.js draws it)
(() => {
  document.head.insertAdjacentHTML('beforeend', '<style>#trm em{display:none}#trm.both canvas{width:calc(250px*var(--z,1.4))}#trm.both{display:flex;flex-direction:column;align-items:center}#trm.both em{display:block;order:-1;font:normal 26px/1.1 var(--fb,"Pixelify Sans",monospace);margin-bottom:5px}#trm.both p{display:block;min-height:26px}#trm.both small{white-space:nowrap}#trm.both.small{bottom:74px}#trm.both.small em,#trm.both.small p{font-size:19px;min-height:20px;margin:3px 0}#trm.both.small small{display:none}</style>');
})();
