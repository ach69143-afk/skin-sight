import { useState } from 'react'

export const BINARY_DEFS = {
  Benign: {
    overview: 'A growth made of normal or mildly altered skin cells that does not invade surrounding tissue or spread elsewhere in the body. Most benign lesions are harmless and require no treatment beyond monitoring.',
    actionLabel: 'What to watch for:',
    actionText: 'Any new asymmetry, irregular border, color change, growth in size, or new symptoms (itching, bleeding) — these can signal a benign lesion is changing and warrant a dermatologist visit even if the current classification is benign.'
  },
  Malignant: {
    overview: 'A growth where cells have begun dividing abnormally and can invade nearby tissue or spread (metastasize) to other parts of the body if untreated. Early detection dramatically improves treatment outcomes for nearly all skin cancer types.',
    actionLabel: 'What to do:',
    actionText: 'A malignant classification here means prompt dermatologist evaluation is strongly advised — most skin cancers are highly treatable when caught early, often with a simple excision.'
  }
}

export const SUBTYPE_DEFS = {
  'Melanocytic Nevus': 'A common mole formed by a cluster of melanocytes (pigment-producing cells). Most people have 10-40 moles; they can be flat or raised, and typically appear in childhood/adolescence. Stable, symmetric moles with even color are almost always harmless. Dermatologists use the ABCDE rule to flag concerning changes: Asymmetry, Border irregularity, Color variation, Diameter >6mm, Evolving over time.',
  'Benign Keratosis-like Lesion': 'An umbrella category mainly covering seborrheic keratoses — waxy, "stuck-on"-looking growths that are extremely common after age 40, caused by a buildup of skin cells rather than sun damage or cancer risk. Can look alarming (dark, rough, raised) but is not cancerous; removed only if irritated or for cosmetic reasons.',
  'Dermatofibroma': 'A firm, small (usually <1cm) nodule that develops in the deeper skin layer, often at the site of a prior minor injury (insect bite, ingrown hair). Typically reddish-brown and dimples inward when pinched from the sides — a classic diagnostic sign. Harmless; removal is cosmetic only.',
  'Vascular Lesion': 'Growths formed from blood vessels, including hemangiomas, angiomas, and pyogenic granulomas. Usually red, purple, or blue in color. Present from birth or develop over time; almost always benign, though rapidly growing or bleeding ones should be checked.',
  'Melanoma': 'The most dangerous form of skin cancer, arising from melanocytes. Can develop from an existing mole or appear as a new spot. Spreads (metastasizes) faster than other skin cancers if untreated, making early detection critical — 5-year survival exceeds 99% when caught before it spreads, but drops sharply once it does. Primary risk factors: UV exposure, fair skin, family history, many/atypical moles.',
  'Basal Cell Carcinoma': "The most common skin cancer overall, arising from basal cells in the skin's deepest epidermal layer. Grows slowly, rarely spreads to other organs, but can damage surrounding skin/tissue if ignored for years. Often appears as a pearly bump, a sore that won't heal, or a flat scar-like area. Highly treatable via excision, Mohs surgery, or topical therapy.",
  'Actinic Keratosis / Intraepithelial Carcinoma': "A rough, scaly, sandpaper-textured patch caused by cumulative UV/sun damage. Actinic keratosis is considered precancerous — a small percentage progress to squamous cell carcinoma if untreated. Intraepithelial carcinoma (Bowen's disease) is an early, non-invasive form of squamous cell carcinoma confined to the top skin layer. Both are very treatable when caught at this stage (cryotherapy, topical medication, or minor excision).",
  'Squamous Cell Carcinoma': "The second most common form of skin cancer, arising from squamous cells in the epidermis. Often appears as a firm red nodule, a flat scaly patch, or a persistent crusted sore. Highly treatable via excision when caught early."
}

export function ExpandableDef({ type, name, isMalignant = false, alwaysExpanded = false }) {
  const [expanded, setExpanded] = useState(false)
  
  let content = null
  if (type === 'binary') {
    const def = isMalignant ? BINARY_DEFS.Malignant : BINARY_DEFS.Benign
    content = (
      <div className="space-y-2">
        <p><strong>Overview:</strong> {def.overview}</p>
        <p><strong>{def.actionLabel}</strong> {def.actionText}</p>
      </div>
    )
  } else {
    content = <p>{SUBTYPE_DEFS[name] || 'Definition not available.'}</p>
  }

  if (alwaysExpanded) {
    return (
      <div className="mt-3 text-xs text-gray-600 leading-relaxed bg-white p-3.5 rounded-lg border border-gray-100 shadow-sm">
        {content}
      </div>
    )
  }

  return (
    <div className="mt-2">
      <button 
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1.5 text-xs font-semibold text-teal-600 hover:text-teal-700 transition-colors"
      >
        {expanded ? 'Hide details' : 'Learn more'}
        <span className={`transform transition-transform duration-200 text-[10px] ${expanded ? 'rotate-180' : ''}`}>
          ▼
        </span>
      </button>
      
      {/* Expanded content */}
      <div 
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          expanded ? 'max-h-96 opacity-100 mt-3' : 'max-h-0 opacity-0 mt-0'
        }`}
      >
        <div className="text-xs text-gray-600 leading-relaxed bg-white p-3.5 rounded-lg border border-gray-100 shadow-sm">
          {content}
        </div>
      </div>
    </div>
  )
}
