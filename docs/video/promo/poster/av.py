def av(k, s=60, bg='#E6FAF0'):
    skin='#FFD9B8'; ink='#2B2B2B'
    hair={'baby':'#6B4A2B','toddler':'#3B2A1E','pre':'#7A4B2A','kid':'#222','ele':'#5A3A22','mid':'#222','high':'#3B2A1E','young':'#6B3E26','adult':'#B9BEC4'}[k]
    shirt={'baby':'#9BD7FF','toddler':'#FFB6C9','pre':'#FFD166','kid':'#EF6B6B','ele':'#5BB98C','mid':'#F59E0B','high':'#4F7BE8','young':'#8B5CF6','adult':'#3E8E6B'}[k]
    r=26 if k=='baby' else 22
    cy=50 if k!='baby' else 52
    g=f'<circle cx="50" cy="50" r="50" fill="{bg}"/><clipPath id="c{k}"><circle cx="50" cy="50" r="50"/></clipPath><g clip-path="url(#c{k})">'
    g+=f'<path d="M12 104 C14 76 32 70 50 70 C68 70 86 76 88 104Z" fill="{shirt}"/>'
    g+=f'<rect x="43" y="62" width="14" height="12" fill="{skin}"/>'
    # 뒤쪽 머리
    if k in('toddler',): g+=f'<circle cx="26" cy="40" r="9" fill="{hair}"/><circle cx="74" cy="40" r="9" fill="{hair}"/>'
    if k=='young': g+=f'<path d="M26 44 C22 70 30 78 36 74 L40 48Z M74 44 C78 70 70 78 64 74 L60 48Z" fill="{hair}"/>'
    g+=f'<circle cx="50" cy="{cy}" r="{r}" fill="{skin}"/>'
    # 앞머리
    top=cy-r
    if k=='baby': g+=f'<path d="M50 {top-1} C40 {top-12} 56 {top-14} 54 {top-5} C52 {top-8} 48 {top-4} 50 {top-1}Z" fill="{hair}" stroke="{hair}" stroke-width="3" stroke-linecap="round"/>'
    elif k=='adult': g+=f'<path d="M28 46 C28 28 72 28 72 46 C66 38 34 38 28 46Z" fill="{hair}"/>'
    elif k=='young': g+=f'<path d="M27 48 C25 24 75 24 73 48 C66 36 50 40 44 33 C42 42 34 44 27 48Z" fill="{hair}"/>'
    else: g+=f'<path d="M28 46 C26 24 74 24 72 46 C64 34 40 36 28 46Z" fill="{hair}"/>'
    # 눈 · 입 · 볼
    g+=f'<circle cx="42" cy="{cy+2}" r="2.6" fill="{ink}"/><circle cx="58" cy="{cy+2}" r="2.6" fill="{ink}"/><path d="M43 {cy+10} Q50 {cy+17} 57 {cy+10}" fill="none" stroke="{ink}" stroke-width="2.4" stroke-linecap="round"/><circle cx="36" cy="{cy+9}" r="3.6" fill="#FF9FB2" opacity=".7"/><circle cx="64" cy="{cy+9}" r="3.6" fill="#FF9FB2" opacity=".7"/>'
    # 소품
    if k=='baby': g+='<path d="M36 74 Q50 86 64 74" fill="#fff" opacity=".9"/>'
    if k=='toddler': g+='<path d="M24 36 l-8 -6 l2 12z M76 36 l8 -6 l-2 12z" fill="#FF7BAC"/>'
    if k=='pre': g+='<line x1="80" y1="60" x2="86" y2="92" stroke="#aaa" stroke-width="1.8"/><ellipse cx="80" cy="46" rx="11" ry="14" fill="#FF4D6D"/>'
    if k=='kid': g+='<path d="M30 72 L34 100 M70 72 L66 100" stroke="#B83232" stroke-width="5" stroke-linecap="round"/>'
    if k=='ele': g+='<rect x="30" y="80" width="40" height="22" rx="3" fill="#2F6F55"/><rect x="34" y="83" width="32" height="16" fill="#F7F3E3"/><line x1="50" y1="83" x2="50" y2="99" stroke="#2F6F55" stroke-width="2"/>'
    if k=='mid': g+='<circle cx="76" cy="86" r="12" fill="#F28C28"/><path d="M64 86 H88 M76 74 V98 M67 77 Q76 86 67 95 M85 77 Q76 86 85 95" stroke="#5B2F0B" stroke-width="1.6" fill="none"/>'
    if k=='high': g+=f'<path d="M26 {top+6} L50 {top-12} L74 {top+6} L50 {top+14}Z" fill="#1F2937"/><path d="M36 {top+10} V{top+20} Q50 {top+26} 64 {top+20} V{top+10}" fill="#1F2937"/><line x1="74" y1="{top+6}" x2="78" y2="{top+22}" stroke="#F6C453" stroke-width="2"/><circle cx="78" cy="{top+24}" r="2.6" fill="#F6C453"/>'
    if k=='young': g+=f'<path d="M25 46 C25 20 75 20 75 46" fill="none" stroke="#222" stroke-width="4"/><rect x="20" y="42" width="9" height="16" rx="4" fill="#222"/><rect x="71" y="42" width="9" height="16" rx="4" fill="#222"/>'
    if k=='adult': g+=f'<circle cx="42" cy="{cy+2}" r="7" fill="none" stroke="{ink}" stroke-width="2"/><circle cx="58" cy="{cy+2}" r="7" fill="none" stroke="{ink}" stroke-width="2"/><line x1="49" y1="{cy+2}" x2="51" y2="{cy+2}" stroke="{ink}" stroke-width="2"/>'
    g+='</g>'
    return f'<svg width="{s}" height="{s}" viewBox="0 0 100 100">{g}</svg>'
def family(s=60):
    return (f'<svg width="{s}" height="{s}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#E6FAF0"/><clipPath id="cf"><circle cx="50" cy="50" r="50"/></clipPath><g clip-path="url(#cf)">'
    '<path d="M2 104 C4 78 18 72 32 72 C46 72 56 78 58 104Z" fill="#3E8E6B"/><circle cx="32" cy="52" r="15" fill="#FFD9B8"/><path d="M17 50 C16 32 48 32 47 50 C42 42 24 42 17 50Z" fill="#3B2A1E"/>'
    '<path d="M44 104 C46 84 56 80 66 80 C80 80 92 86 94 104Z" fill="#F59E0B"/><circle cx="72" cy="66" r="12" fill="#FFD9B8"/><path d="M60 64 C59 52 85 52 84 64 C80 58 66 58 60 64Z" fill="#222"/>'
    '<circle cx="27" cy="53" r="1.8" fill="#2B2B2B"/><circle cx="38" cy="53" r="1.8" fill="#2B2B2B"/><path d="M28 59 Q33 63 38 59" fill="none" stroke="#2B2B2B" stroke-width="1.8" stroke-linecap="round"/>'
    '<circle cx="68" cy="67" r="1.6" fill="#2B2B2B"/><circle cx="76" cy="67" r="1.6" fill="#2B2B2B"/><path d="M68 72 Q72 75 76 72" fill="none" stroke="#2B2B2B" stroke-width="1.6" stroke-linecap="round"/></g></svg>')
def friends(s=60):
    return (f'<svg width="{s}" height="{s}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#E6FAF0"/><clipPath id="cg"><circle cx="50" cy="50" r="50"/></clipPath><g clip-path="url(#cg)">'
    '<path d="M0 104 C2 80 16 74 30 74 C44 74 54 80 56 104Z" fill="#5BB98C"/><circle cx="30" cy="54" r="15" fill="#FFD9B8"/><path d="M15 52 C14 34 46 34 45 52 C40 44 22 44 15 52Z" fill="#5A3A22"/>'
    '<path d="M46 104 C48 80 60 74 74 74 C88 74 98 80 100 104Z" fill="#EF6B6B"/><circle cx="72" cy="54" r="15" fill="#FFD9B8"/><path d="M57 52 C56 34 88 34 87 52 C82 44 64 44 57 52Z" fill="#222"/>'
    '<circle cx="25" cy="55" r="1.8" fill="#2B2B2B"/><circle cx="36" cy="55" r="1.8" fill="#2B2B2B"/><path d="M26 61 Q31 65 36 61" fill="none" stroke="#2B2B2B" stroke-width="1.8" stroke-linecap="round"/>'
    '<circle cx="67" cy="55" r="1.8" fill="#2B2B2B"/><circle cx="78" cy="55" r="1.8" fill="#2B2B2B"/><path d="M68 61 Q73 65 78 61" fill="none" stroke="#2B2B2B" stroke-width="1.8" stroke-linecap="round"/></g></svg>')
