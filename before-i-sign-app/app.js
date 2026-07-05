const imageInput = document.getElementById('imageInput');
const previewList = document.getElementById('previewList');
const ocrBtn = document.getElementById('ocrBtn');
const ocrStatus = document.getElementById('ocrStatus');
const contractText = document.getElementById('contractText');
const sampleBtn = document.getElementById('sampleBtn');
const analyzeBtn = document.getElementById('analyzeBtn');
const installBtn = document.getElementById('installBtn');
const resetBtn = document.getElementById('resetBtn');
const contractType = document.getElementById('contractType');
const userRole = document.getElementById('userRole');
const stateSelect = document.getElementById('stateSelect');
const mainConcern = document.getElementById('mainConcern');
const resultsCard = document.getElementById('resultsCard');
const cautionBadge = document.getElementById('cautionBadge');
const docTypeOut = document.getElementById('docTypeOut');
const concernOut = document.getElementById('concernOut');
const rentOut = document.getElementById('rentOut');
const depositOut = document.getElementById('depositOut');
const lateFeeOut = document.getElementById('lateFeeOut');
const entryNoticeOut = document.getElementById('entryNoticeOut');
const bottomLine = document.getElementById('bottomLine');
const flagsList = document.getElementById('flagsList');
const questionsList = document.getElementById('questionsList');
const downloadBtn = document.getElementById('downloadBtn');
const copyBtn = document.getElementById('copyBtn');
const saveBtn = document.getElementById('saveBtn');
const loadBtn = document.getElementById('loadBtn');
const extractedText = document.getElementById('extractedText');

let selectedFiles = [];
let latestFindings = null;
let deferredInstallPrompt = null;
const fallbackSampleContract = `RESIDENTIAL LEASE EXCERPT\n\nTenant shall pay monthly rent of $2,450 due on the first day of each month. Any payment received after the fifth day of the month is subject to a late fee of $125 plus $15 per day until paid.\n\nLandlord may enter the premises at any time upon 12 hours notice for inspection, repairs, or to show the unit to prospective tenants or buyers. In the event of emergency, no notice is required.\n\nTenant shall pay a security deposit of $2,450. Landlord may apply the deposit to unpaid rent, cleaning, repainting, carpet treatment, key replacement, administrative handling, or any other costs Landlord reasonably determines were caused during the tenancy.\n\nIf Tenant vacates before the end of the lease term, Tenant remains responsible for rent through the end of the term, plus a lease-break fee equal to two months' rent.\n\nIf more than one Tenant signs this Lease, each Tenant is jointly and severally liable for all rent, fees, damages, and other obligations under this Lease.\n\nWater and sewer shall be allocated monthly by Landlord using a ratio utility billing system. Pet occupancy is subject to a $400 non-refundable pet fee and $50 monthly pet rent.`;

const riskRules = [
  {
    key: 'auto-renewal',
    label: 'Auto-renewal or renewal trap',
    patterns: [/auto\s*renew/i, /automatic(?:ally)?\s+renew/i, /renews?\s+for\s+successive\s+terms/i, /holdover/i],
    why: 'This can lock you into another term if you miss a notice window.',
    plain: 'If you forget to cancel on time, the agreement may keep going and keep charging you.',
    ask: 'Can this be shortened, made optional, or converted to month-to-month after the first term?',
    severity: 'warn'
  },
  {
    key: 'deposit',
    label: 'Security deposit deductions that are too broad',
    patterns: [/security deposit/i, /deposit/i, /non-refundable deposit/i, /cleaning/i, /repainting/i, /administrative handling/i],
    why: 'A broad deposit clause can make it easy for a landlord to keep money for vague or inflated reasons.',
    plain: 'You may have a harder time getting your deposit back than you expect.',
    ask: 'What exact deductions are allowed, and which ones are normal wear and tear that should not come out of the deposit?',
    severity: 'warn'
  },
  {
    key: 'entry',
    label: 'Landlord entry / privacy clause',
    patterns: [/enter the premises/i, /landlord may enter/i, /notice for inspection/i, /show the unit/i],
    why: 'Short notice or vague entry rights can create privacy and quiet-enjoyment problems during the lease term.',
    plain: 'The landlord may be giving themself more access to the unit than you would expect.',
    ask: 'How much notice is required before entry, and can the reasons for entry be narrowed?',
    severity: 'normal'
  },
  {
    key: 'late-rent',
    label: 'Late-rent fees that stack up fast',
    patterns: [/late fee/i, /per day/i, /daily fee/i, /interest on unpaid rent/i],
    why: 'A modest-looking late fee can snowball quickly if it also includes per-day charges or interest.',
    plain: 'Missing rent by a few days could cost a lot more than you think.',
    ask: 'Is there a grace period, and what is the maximum total late charge that can be added?',
    severity: 'warn'
  },
  {
    key: 'lease-break',
    label: 'Early termination / lease-break penalty',
    patterns: [/lease-break fee/i, /vacates before the end/i, /responsible for rent through the end/i, /early termination/i],
    why: 'This can leave you owing months of rent plus extra fees if you need to move early.',
    plain: 'Getting out of the lease may be expensive even if you find a replacement or have a real reason to move.',
    ask: 'What happens if you need to move early, and is there a duty to mitigate by re-renting the unit?',
    severity: 'warn'
  },
  {
    key: 'joint-liability',
    label: 'Joint and several roommate liability',
    patterns: [/jointly and severally liable/i, /joint and several/i, /each tenant is liable/i],
    why: 'If a roommate stops paying, you may be on the hook for the entire rent and damage bill.',
    plain: 'Your roommate’s problem can become your full financial problem.',
    ask: 'If one signer defaults, are the others responsible for the full amount, and is there any cap or separate accounting?',
    severity: 'warn'
  },
  {
    key: 'utilities',
    label: 'Utilities or extra housing costs that are hard to predict',
    patterns: [/utilities/i, /ratio utility billing/i, /allocated monthly/i, /common area/i, /trash fee/i],
    why: 'Variable utility formulas and extra charges can make the real monthly cost higher than the advertised rent.',
    plain: 'The sticker rent may not be the real monthly price.',
    ask: 'How are utilities calculated, what has the average monthly total been, and what extra recurring charges should you expect?',
    severity: 'normal'
  },
  {
    key: 'pet-fees',
    label: 'Pet fees or recurring pet rent',
    patterns: [/pet fee/i, /pet rent/i, /animal fee/i],
    why: 'Pet language can add large upfront and monthly costs, sometimes with little detail on when they change.',
    plain: 'Keeping a pet may cost more than the listing suggested.',
    ask: 'Are pet fees refundable, and can pet rent or pet rules change mid-lease?',
    severity: 'normal'
  },
  {
    key: 'indemnity',
    label: 'Indemnity / hold harmless language',
    patterns: [/indemnif/i, /hold harmless/i, /defend, indemnify/i],
    why: 'This may shift legal or financial risk onto you even when the wording looks standard.',
    plain: 'You may be agreeing to protect or repay the other side if something goes wrong.',
    ask: 'Can this be narrowed to losses you directly caused, with a reasonable cap?',
    severity: 'warn'
  },
  {
    key: 'liability',
    label: 'One-sided liability exposure',
    patterns: [/limitation of liability/i, /liable for any and all/i, /consequential damages/i, /personal guarantee/i],
    why: 'The money downside may be much more one-sided than it appears.',
    plain: 'If there is a dispute, you may be exposed to more risk than the other side.',
    ask: 'Is liability mutual, and is there a fair cap on damages?',
    severity: 'warn'
  },
  {
    key: 'termination',
    label: 'Cancellation / termination rules',
    patterns: [/terminate(?:d|ion)?/i, /written notice/i, /for cause/i, /for convenience/i, /default/i, /accelerat/i],
    why: 'One side may be able to cancel more easily while you stay stuck with fees or obligations.',
    plain: 'Leaving early or getting out of the agreement may be harder than it sounds.',
    ask: 'What is the exact exit path, notice period, and penalty if the relationship ends early?',
    severity: 'warn'
  },
  {
    key: 'fees',
    label: 'Fees, penalties, or non-refundable charges',
    patterns: [/late fee/i, /administrative fee/i, /interest at/i, /non-refundable/i, /cleaning fee/i, /collection costs/i],
    why: 'Small fee clauses can become expensive once things go sideways.',
    plain: 'You may owe more than expected for timing slips, cancellation, or disputes.',
    ask: 'Which charges are fixed, which are discretionary, and when exactly do they apply?',
    severity: 'normal'
  },
  {
    key: 'scope',
    label: 'Vague scope or deliverables',
    patterns: [/scope of work/i, /deliverables/i, /commercially reasonable/i, /as needed/i],
    why: 'Vague obligations create disputes later because nobody can prove what was promised.',
    plain: 'You may be agreeing to something that is not clearly defined.',
    ask: 'Can the scope, timing, and acceptance terms be made more specific?',
    severity: 'normal'
  },
  {
    key: 'non-compete',
    label: 'Exclusivity / non-compete / non-solicit',
    patterns: [/non-?compete/i, /exclusive/i, /exclusivity/i, /non-solicit/i, /solicit/i],
    why: 'This can limit who you work with or what you can do next.',
    plain: 'You may be giving up business freedom or future options.',
    ask: 'How narrow can this be made in time, geography, or customer scope?',
    severity: 'warn'
  },
  {
    key: 'arbitration',
    label: 'Arbitration / venue / governing law',
    patterns: [/arbitrat/i, /venue/i, /governing law/i, /jurisdiction/i],
    why: 'Disputes may be forced into a forum or state that favors the other side.',
    plain: 'If something goes wrong, fighting it back may be harder and more expensive than expected.',
    ask: 'Can disputes be handled in a more neutral place or under clearer rules?',
    severity: 'normal'
  }
];

sampleBtn.addEventListener('click', async () => {
  try {
    const response = await fetch('sample-contract.txt');
    if (!response.ok) throw new Error('Sample fetch failed');
    contractText.value = await response.text();
    ocrStatus.textContent = 'Loaded sample lease text.';
  } catch {
    contractText.value = fallbackSampleContract;
    ocrStatus.textContent = 'Loaded fallback sample lease text.';
  }
});

// Demo-mode auto-trigger (only fires with #demo or #demo-results hash)
if (window.location.hash === '#demo' || window.location.hash === '#demo-results') {
  window.addEventListener('load', async () => {
    setTimeout(() => sampleBtn.click(), 300);
    if (window.location.hash === '#demo-results') {
      setTimeout(() => analyzeBtn.click(), 1500);
    }
  });
}

resetBtn.addEventListener('click', () => {
  selectedFiles = [];
  latestFindings = null;
  imageInput.value = '';
  previewList.innerHTML = '';
  contractText.value = '';
  resultsCard.classList.add('hidden');
  extractedText.textContent = '';
  ocrStatus.textContent = 'Cleared. Add lease images or paste text.';
  cautionBadge.textContent = 'Caution: —';
  docTypeOut.textContent = '—';
  concernOut.textContent = '—';
  rentOut.textContent = '—';
  depositOut.textContent = '—';
  lateFeeOut.textContent = '—';
  entryNoticeOut.textContent = '—';
  bottomLine.textContent = '—';
  flagsList.innerHTML = '';
  questionsList.innerHTML = '';
});

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installBtn.classList.remove('hidden');
});

installBtn.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice.catch(() => null);
  deferredInstallPrompt = null;
  installBtn.classList.add('hidden');
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch(() => {});
  });
}

imageInput.addEventListener('change', () => {
  selectedFiles = [...imageInput.files];
  previewList.innerHTML = '';
  selectedFiles.forEach(file => {
    const img = document.createElement('img');
    img.src = URL.createObjectURL(file);
    img.alt = file.name;
    previewList.appendChild(img);
  });
  ocrStatus.textContent = selectedFiles.length ? `${selectedFiles.length} image(s) ready.` : 'No images selected.';
});

ocrBtn.addEventListener('click', async () => {
  if (!selectedFiles.length) {
    ocrStatus.textContent = 'Add at least one image first.';
    return;
  }

  ocrBtn.disabled = true;
      ocrStatus.textContent = 'Reading lease images...';
  let combinedText = '';

  try {
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      ocrStatus.textContent = `Reading page ${i + 1} of ${selectedFiles.length}...`;
      const result = await Tesseract.recognize(file, 'eng');
      combinedText += `\n\n--- Page ${i + 1} ---\n${result.data.text}`;
    }
    contractText.value = combinedText.trim();
    ocrStatus.textContent = 'Text extracted. You can edit it before running analysis.';
  } catch (error) {
    console.error(error);
    ocrStatus.textContent = 'OCR hit a problem. You can still paste the contract text manually.';
  } finally {
    ocrBtn.disabled = false;
  }
});

analyzeBtn.addEventListener('click', () => {
  const text = contractText.value.trim();
  if (!text) {
    alert('Add lease text or extract it from images first.');
    return;
  }

  // Tiny loading state to make it feel responsive even though analysis is sync.
  const originalLabel = analyzeBtn.textContent;
  analyzeBtn.disabled = true;
  analyzeBtn.textContent = 'Building your brief…';
  setTimeout(() => {
    try {
      const findings = analyzeContract(text);
      renderResults(findings, text);
    } finally {
      analyzeBtn.disabled = false;
      analyzeBtn.textContent = originalLabel;
    }
  }, 60);
});

function analyzeContract(text) {
  const lowered = text.toLowerCase();
  const matches = riskRules.filter(rule => rule.patterns.some(pattern => pattern.test(lowered)));
  const flagItems = matches.length ? matches : [{
    label: 'No obvious lease traps found by the quick scan',
    why: 'That does not mean the lease is safe. It just means the MVP did not hit its current rules.',
    plain: 'Important risk can still hide in wording, state-law issues, riders, numbers, or missing details.',
    ask: 'What rent, deposit, notice, or move-out terms should be clarified before signing?',
    severity: 'normal'
  }];

  const warnCount = flagItems.filter(item => item.severity === 'warn').length;
  const caution = warnCount >= 3 ? 'High' : warnCount >= 1 ? 'Medium' : 'Low';
  const bottom = buildBottomLine(flagItems, caution);

  return {
    documentType: contractType.value,
    concern: mainConcern.value,
    caution,
    extractedFacts: extractKeyFacts(text),
    flags: flagItems.map(flag => ({ ...flag, legal: buildStateNote(flag.key, stateSelect.value) })),
    questions: buildQuestions(flagItems),
    bottom
  };
}

function extractKeyFacts(text) {
  const moneyMatches = [...text.matchAll(/\$\s?([\d,]+(?:\.\d{2})?)/g)].map(match => `$${match[1]}`);
  const rentMatch = text.match(/monthly rent of\s*(\$\s?[\d,]+(?:\.\d{2})?)/i) || text.match(/rent of\s*(\$\s?[\d,]+(?:\.\d{2})?)/i);
  const depositMatch = text.match(/security deposit of\s*(\$\s?[\d,]+(?:\.\d{2})?)/i) || text.match(/deposit of\s*(\$\s?[\d,]+(?:\.\d{2})?)/i);
  const lateFeeMatch = text.match(/late fee of\s*(\$\s?[\d,]+(?:\.\d{2})?)([^.\n]*)/i);
  const entryMatch = text.match(/(\d+\s*(?:hours?|days?)\s+notice)/i);

  return {
    rent: rentMatch ? rentMatch[1].replace(/\s+/g, '') : 'Not clearly found',
    deposit: depositMatch ? depositMatch[1].replace(/\s+/g, '') : 'Not clearly found',
    lateFee: lateFeeMatch ? `${lateFeeMatch[1].replace(/\s+/g, '')}${lateFeeMatch[2] ? lateFeeMatch[2].trim() : ''}` : (moneyMatches[1] || moneyMatches[0] || 'Not clearly found'),
    entryNotice: entryMatch ? entryMatch[1] : 'Not clearly found'
  };
}

function buildQuestions(flags) {
  return flags.slice(0, 5).map(flag => flag.ask);
}

function buildBottomLine(flags, caution) {
  if (flags.length === 1 && flags[0].label.startsWith('No obvious trap')) {
    return 'Nothing major jumped out in the first-pass scan, but this should still be treated as a draft review, not a green light.';
  }

  if (caution === 'High') {
    return 'This lease has several clauses worth slowing down for. Do not sign casually until those points are understood or clarified.';
  }
  if (caution === 'Medium') {
    return 'This lease may still work, but there are enough risk signals that you should ask a few pointed questions before signing.';
  }
  return 'This scan found lighter risk signals, but you should still confirm the money terms, entry rights, move-out rules, and deadlines in plain English.';
}

function buildStateNote(key, state) {
  const notes = {
    Massachusetts: {
      indemnity: 'Massachusetts-specific enforcement can still depend on the exact contract type and context; broad risk-shifting language deserves a second look.',
      'auto-renewal': 'Notice-window and renewal wording should be checked carefully against the practical realities of the deal and any local rules.',
      deposit: 'Massachusetts has specific rules around holding, documenting, and returning residential security deposits, so broad deduction language deserves extra caution.',
      'late-rent': 'Massachusetts-specific limits and landlord-tenant rules can matter when fees pile on, so stacked daily charges deserve a second look.',
      entry: 'Massachusetts tenants should read entry clauses carefully and compare them against local landlord-tenant expectations on notice and quiet enjoyment.'
    },
    'New York': {
      fees: 'New York users should read fee and penalty language carefully because the real risk often sits in how charges stack up.',
      deposit: 'New York lease disputes often turn on deposit handling and itemized deductions, so vague cleaning or admin charges deserve extra caution.'
    },
    California: {
      'non-compete': 'California is notable for restrictions around some non-compete-style language, so broad restrictions deserve special caution.',
      deposit: 'California renters should read deposit, cleaning, and damage language carefully because itemization and lawful deductions matter a lot in practice.'
    }
  };
  return (notes[state] && notes[state][key]) || `Check whether ${state} law changes how enforceable or risky this clause really is.`;
}

function renderResults(findings, rawText) {
  latestFindings = findings;
  resultsCard.classList.remove('hidden');
  cautionBadge.textContent = `Caution: ${findings.caution}`;
  cautionBadge.classList.remove('caution-low', 'caution-medium', 'caution-high');
  cautionBadge.classList.add('caution-' + findings.caution.toLowerCase());
  docTypeOut.textContent = `${findings.documentType} · ${userRole.value} · ${stateSelect.value}`;
  concernOut.textContent = findings.concern;
  rentOut.textContent = findings.extractedFacts.rent;
  depositOut.textContent = findings.extractedFacts.deposit;
  lateFeeOut.textContent = findings.extractedFacts.lateFee;
  entryNoticeOut.textContent = findings.extractedFacts.entryNotice;
  bottomLine.textContent = findings.bottom;
  extractedText.textContent = rawText;

  flagsList.innerHTML = '';
  findings.flags.forEach(flag => {
    const item = document.createElement('article');
    item.className = `flag-item ${flag.severity === 'warn' ? 'warn' : ''}`;
    item.innerHTML = `
      <h4>${flag.label}</h4>
      <p><strong>Why it matters:</strong> ${flag.why}</p>
      <p><strong>Plain English:</strong> ${flag.plain}</p>
      <p><strong>Question to ask:</strong> ${flag.ask}</p>
      <p><strong>State-law note:</strong> ${flag.legal}</p>
    `;
    flagsList.appendChild(item);
  });

  questionsList.innerHTML = '';
  findings.questions.forEach(question => {
    const li = document.createElement('li');
    li.textContent = question;
    questionsList.appendChild(li);
  });

  resultsCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

copyBtn.addEventListener('click', async () => {
  if (!latestFindings) return;
  const text = latestFindings.questions.join('\n');
  try {
    await navigator.clipboard.writeText(text);
    copyBtn.textContent = 'Copied';
    setTimeout(() => (copyBtn.textContent = 'Copy questions'), 1200);
  } catch {
    copyBtn.textContent = 'Copy failed';
    setTimeout(() => (copyBtn.textContent = 'Copy questions'), 1200);
  }
});

downloadBtn.addEventListener('click', () => {
  if (!latestFindings) return;
  if (window.jspdf && window.jspdf.jsPDF) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: 'letter' });
    const left = 48;
    const maxWidth = 520;
    let y = 54;

    const addBlock = (text, size = 11, gap = 10) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(size);
      const lines = doc.splitTextToSize(text, maxWidth);
      const lineHeight = size * 1.45;
      if (y + lines.length * lineHeight > 740) {
        doc.addPage();
        y = 54;
      }
      doc.text(lines, left, y);
      y += lines.length * lineHeight + gap;
    };

    const addHeading = (text) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      if (y > 700) {
        doc.addPage();
        y = 54;
      }
      doc.text(text, left, y);
      y += 24;
    };

    addHeading('Before I Sign — Pro Lease Brief');
    addBlock(`Document type: ${latestFindings.documentType}`);
    addBlock(`Role: ${userRole.value}`);
    addBlock(`State: ${stateSelect.value}`);
    addBlock(`Main concern: ${latestFindings.concern}`);
    addBlock(`Caution level: ${latestFindings.caution}`);

    addHeading('Bottom line');
    addBlock(latestFindings.bottom);

    addHeading('What stands out');
    latestFindings.flags.forEach((flag, i) => {
      addBlock(`${i + 1}. ${flag.label}`, 12, 4);
      addBlock(`Why it matters: ${flag.why}`);
      addBlock(`Plain English: ${flag.plain}`);
      addBlock(`Question to ask: ${flag.ask}`);
      addBlock(`State-law note: ${flag.legal}`);
    });

    addHeading('Questions to ask before signing');
    latestFindings.questions.forEach((question, i) => addBlock(`${i + 1}. ${question}`));

    addHeading('Reminder');
    addBlock('Informational review only, not legal advice. For a lease you cannot afford to get wrong, have a licensed attorney review it before signing.');

    doc.save('before-i-sign-brief.pdf');
    return;
  }

  const body = [
    'Before I Sign — Pro Lease Brief',
    '',
    `Document type: ${latestFindings.documentType}`,
    `Role: ${userRole.value}`,
    `State: ${stateSelect.value}`,
    `Concern: ${latestFindings.concern}`,
    `Caution: ${latestFindings.caution}`,
    '',
    `Bottom line: ${latestFindings.bottom}`,
    '',
    'Questions to ask before signing:',
    ...latestFindings.questions.map((q, i) => `${i + 1}. ${q}`)
  ].join('\n');

  const blob = new Blob([body], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'before-i-sign-brief.txt';
  a.click();
  URL.revokeObjectURL(url);
});

saveBtn.addEventListener('click', () => {
  if (!latestFindings) return;
  const payload = {
    findings: latestFindings,
    rawText: extractedText.textContent,
    role: userRole.value,
    state: stateSelect.value
  };
  localStorage.setItem('before-i-sign-last-brief', JSON.stringify(payload));
  saveBtn.textContent = 'Saved';
  setTimeout(() => (saveBtn.textContent = 'Save brief'), 1200);
});

loadBtn.addEventListener('click', () => {
  const raw = localStorage.getItem('before-i-sign-last-brief');
  if (!raw) {
    loadBtn.textContent = 'No saved brief';
    setTimeout(() => (loadBtn.textContent = 'Load saved brief'), 1200);
    return;
  }
  try {
    const payload = JSON.parse(raw);
    userRole.value = payload.role || userRole.value;
    stateSelect.value = payload.state || stateSelect.value;
    renderResults(payload.findings, payload.rawText || '');
    loadBtn.textContent = 'Loaded';
    setTimeout(() => (loadBtn.textContent = 'Load saved brief'), 1200);
  } catch {
    loadBtn.textContent = 'Load failed';
    setTimeout(() => (loadBtn.textContent = 'Load saved brief'), 1200);
  }
});
