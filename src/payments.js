import {icon} from './icons.js';
import {NAMES} from './board.js';

const format = new Intl.NumberFormat('en-US');
const clamp = x => Math.max(0, Math.min(1, x));
const easeOut = x => 1 - (1 - x) ** 3;

// The rules settle the whole action immediately. Only the displayed balance
// follows the individual transfers, using the same clock as pawn movement.
export function createPayments(wallet, avatar) {
  const panel = document.querySelector('#payment');
  const number = wallet.querySelector('[data-balance]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const setBalance = value => { number.textContent = format.format(value); };

  function badge(id, amount, income) {
    return `<div class="money-badge ${income?'credit':'debit'}" data-player="${id}">
      ${avatar(id)}<div><span>${NAMES[id]}</span>
      <strong>${income?'+':'−'}${format.format(amount)}</strong></div></div>`;
  }

  function show({from, to, amount}, before, after) {
    const giving = from !== null;
    const receiving = to !== null;
    const rent = giving && receiving;
    const gain = after > before;
    const motion = !reduced.matches;
    const count = motion ? 7 : 0;
    const arrow = '<svg class="cash-arrow" viewBox="0 0 48 26" aria-hidden="true"><path d="M5 13H42M30 3L42 13L30 23"/></svg>';
    panel.innerHTML = (giving ? badge(from, amount, false) : '') +
      (rent ? arrow : '') + (receiving ? badge(to, amount, true) : '') +
      '<div class="coin-flight" aria-hidden="true">' + ('<i>'+icon('coin')+'</i>').repeat(count) + '</div>';
    panel.hidden = false;
    wallet.classList.add(gain ? 'credit' : 'debit');
    const chips = [...panel.querySelectorAll('.money-badge')];
    const coins = [...panel.querySelectorAll('.coin-flight i')];

    // Values are relative to the middle of the effect, in screen pixels.
    // Rent travels between portraits even when the landlord is off camera.
    let width, height, x0, y0, x1, y1, unit;
    function measure() {
      width = innerWidth;
      height = innerHeight;
      const origin = panel.getBoundingClientRect();
      unit = origin.height / 76;
      if (rent) {
        x1 = origin.width * .235;
        x0 = -x1;
        y0 = y1 = -origin.height * .35;
      } else {
        const coin = wallet.querySelector('.coin').getBoundingClientRect();
        const dx = coin.left + coin.width / 2 - origin.left - origin.width / 2;
        const dy = coin.top + coin.height / 2 - origin.top - origin.height / 2;
        x0 = gain ? 0 : dx;
        y0 = gain ? 0 : dy;
        x1 = gain ? dx : 0;
        y1 = gain ? dy : 0;
      }
    }
    measure();

    function frame(t) {
      if (width !== innerWidth || height !== innerHeight) measure();
      const change = motion ? easeOut(clamp((t - (gain ? .29 : .07)) / .5)) : 1;
      setBalance(Math.round(before + (after - before) * change));
      if (!motion) return;

      const fade = clamp((t - .81) / .19);
      chips.forEach((chip, i) => {
        const entrance = clamp((t - .066 * i) / .19);
        const pop = easeOut(entrance) + .13 * Math.sin(Math.PI * entrance);
        const dy = 18 * (1 - entrance) + fade * (chip.classList.contains('credit') ? -34 : 24);
        chip.style.opacity = clamp(entrance * 3) * (1 - fade);
        chip.style.transform = `translateY(${dy}rem) scale(${.55 + .45 * pop})`;
      });
      const kick = Math.sin(Math.PI * clamp((t - (gain ? .37 : .02)) / .48));
      wallet.style.transform = `scale(${1 + kick * .14})`;
      panel.style.opacity = 1 - fade;
      coins.forEach((node, i) => {
        const f = clamp((t - .07 - .045 * i) / .48);
        const lift = 4 * f * (1 - f);
        const spread = (i % 3 - 1) * unit * 18;
        const x = x0 + (x1 - x0) * f + lift * spread;
        const y = y0 + (y1 - y0) * f - lift * unit * ((rent ? 43 : 79) + (i * 13 % 47));
        const scale = Math.min(1, f * 9, (1 - f) * 9) * (.78 + (i % 3) * .14);
        const spin = .14 + .86 * Math.abs(Math.cos(f * Math.PI * 3 + i));
        node.style.transform = `translate(${x}px,${y}px) rotate(${(f-.5)*75}deg) scale(${scale*spin},${scale})`;
      });
    }
    frame(0);
    return frame;
  }

  function clear() {
    panel.hidden = true;
    panel.replaceChildren();
    panel.style.opacity = '';
    wallet.classList.remove('credit','debit');
    wallet.style.transform = '';
  }

  return {show, clear, balance(value) { if (panel.hidden) setBalance(value); }};
}
