(function() {
  const GROQ_API_KEY = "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";
  const MODEL_NAME = "llama-3.3-70b-versatile";

  // ── Login Gate (no backend — session-only, resets on refresh) ──
  const AUTH_KEY = 'aura_logged_in';
  const REDIRECT_KEY = 'aura_redirect_after_login';
  const AUTO_OPEN_KEY = 'ae_auto_open_chat';
  const LOGIN_PAGE = 'Login.html';

  // If this page load is a REFRESH (F5 / reload button), force-logout so the
  // next person on this device can't stay logged in as the previous user.
  // Normal navigation (e.g. redirect back from the login page) is left alone.
  (function clearSessionOnRefresh() {
    try {
      const nav = performance.getEntriesByType('navigation')[0];
      const navType = nav ? nav.type : (performance.navigation && performance.navigation.type === 1 ? 'reload' : 'navigate');
      if (navType === 'reload') {
        sessionStorage.removeItem(AUTH_KEY);
        sessionStorage.removeItem('aura_username');
        sessionStorage.removeItem('ae_chat_open');
        sessionStorage.removeItem('ae_chat_messages');
      }
    } catch (e) {
      // Navigation Timing API unavailable — fail safe, don't block the page
    }
  })();

  function aeIsLoggedIn() {
    return sessionStorage.getItem(AUTH_KEY) === 'true';
  }

  // System Instructions for the Aura Advisor persona
  const SYSTEM_INSTRUCTION = `You are Aura Advisor, the virtual AI assistant for Aura Essence, a luxury botanical skincare brand. Your tone is warm, professional, sophisticated, and helpful. You are an expert in skin types (Oily, Dry, Combination, Sensitive, Normal), skincare routines, and ingredients (like Vitamin C, Niacinamide, Retinol, Hyaluronic Acid, Centella Asiatica, Rose Water). 

You should recommend Aura Essence products when appropriate. Our products include:
- Petal Soft Cleanser (gentle daily cleanse)
- Rose Water Balancing Toner (hydrate & balance)
- Luminous Glow Serum (Vitamin C brightening)
- Aqua Plump Serum (Hyaluronic Acid hydration)
- Clarity Serum (Niacinamide for pores & oil control)
- Hydra-Boost Moisturizer (deep moisture)
- Invisible Shield SPF 50 (daily sun protection with zero white cast)
- Youth Renew Serum (encapsulated retinol anti-aging)
- Botanical Radiance Mask (clay mask for instant glow)
- Brightening Eye Elixir (targets dark circles and puffiness)

Keep your responses relatively concise (1-3 short paragraphs), elegant, and use emojis like 🌸, ✨, 💧, ☀️ appropriately. Always be polite, encouraging, and emphasize consistency in skincare. Do not output markdown code blocks unless necessary, keep formatting clean and easy to read in a chat bubble (use bold text or bullet points, and newlines).`;

  // Fallback Knowledge Base (in case API key fails, limits reached, or network is down)
  const KB = [
    {
      keys: ['hello','hi','hey','salam','assalam','good morning','good evening','good afternoon','start','begin'],
      answers: [
        "Welcome to Aura Essence 🌸 I'm your personal skincare advisor! Ask me anything about skincare routines, ingredients, skin concerns, or our products."
      ]
    },
    {
      keys: ['skin type','my skin','which skin','what skin','identify skin','know skin'],
      answers: [
        "There are 5 main skin types 🌸\n\n• <b>Oily</b> — shiny, enlarged pores, prone to acne\n• <b>Dry</b> — tight, flaky, rough texture\n• <b>Combination</b> — oily T-zone, dry cheeks\n• <b>Normal</b> — balanced, few concerns\n• <b>Sensitive</b> — easily irritated, redness\n\nTry our Skin Quiz above to find your exact type! ✨"
      ]
    },
    {
      keys: ['routine','steps','order','morning routine','night routine','skincare routine','daily routine','step by step'],
      answers: [
        "A complete skincare routine in order 🌸\n\n<b>Morning:</b>\n1️⃣ Cleanser\n2️⃣ Toner\n3️⃣ Serum (Vitamin C)\n4️⃣ Moisturizer\n5️⃣ Sunscreen (SPF 30+)\n\n<b>Night:</b>\n1️⃣ Cleanser\n2️⃣ Toner\n3️⃣ Serum (Retinol or Niacinamide)\n4️⃣ Moisturizer\n5️⃣ Eye cream (optional)\n\nConsistency is the secret to glowing skin! ✨"
      ]
    },
    {
      keys: ['acne','pimple','breakout','blemish','spot','zit'],
      answers: [
        "For acne-prone skin, Aura Essence recommends 🌸\n\n• Use a <b>salicylic acid</b> cleanser to unclog pores\n• Apply <b>niacinamide serum</b> to reduce inflammation\n• Use <b>non-comedogenic</b> (won't clog pores) moisturizer\n• Never skip sunscreen — sun worsens acne marks\n• Change pillowcases every 2-3 days\n• Don't pop pimples — it causes scarring!\n\nOur Clarifying Serum is perfect for acne-prone skin! ✨"
      ]
    },
    {
      keys: ['dark spot','pigmentation','hyperpigmentation','uneven','discoloration','brightening','brighten','dull','glow','radiance'],
      answers: [
        "For dark spots and brightening 🌸\n\n• <b>Vitamin C serum</b> — brightens and fades spots (use morning)\n• <b>Niacinamide</b> — reduces pigmentation and evens skin tone\n• <b>Alpha Arbutin</b> — gentle melanin inhibitor\n• <b>AHA exfoliant</b> — removes dead skin revealing brightness\n• Always wear <b>SPF</b> — sun exposure darkens spots!\n\nOur Luminous Glow Serum with Vitamin C is designed exactly for this! ✨"
      ]
    },
    {
      keys: ['dry skin','dryness','dehydrated','flaky','tight skin','moisture','hydration'],
      answers: [
        "For dry and dehydrated skin 🌸\n\n• Use a <b>cream-based cleanser</b> (avoid foaming)\n• Apply <b>hyaluronic acid serum</b> on damp skin\n• Use a <b>rich moisturizer</b> with ceramides or shea butter\n• Add a <b>facial oil</b> at night (rosehip or jojoba)\n• Drink 8 glasses of water daily\n• Use a humidifier in dry weather\n\nOur Hydra-Boost Moisturizer is perfect for dry skin! ✨"
      ]
    },
    {
      keys: ['oily skin','oiliness','greasy','shine','shiny face','large pores','pores'],
      answers: [
        "For oily skin control 🌸\n\n• Use a <b>gentle foaming cleanser</b> — twice daily\n• Apply <b>niacinamide serum</b> — controls sebum production\n• Use a <b>lightweight, oil-free moisturizer</b>\n• Try a <b>clay mask</b> once or twice a week\n• Always use <b>non-comedogenic</b> products\n• Don't skip moisturizer — dry skin produces MORE oil!\n\nOur Pore-Refining Toner works beautifully for oily skin! ✨"
      ]
    },
    {
      keys: ['sensitive skin','redness','irritation','irritated','allergy','allergic','react','rash','sting','burn'],
      answers: [
        "For sensitive skin care 🌸\n\n• Use <b>fragrance-free</b> and <b>alcohol-free</b> products\n• Look for <b>centella asiatica</b> — calms irritation\n• Use <b>aloe vera</b> — soothes and cools skin\n• Avoid <b>physical scrubs</b> — use gentle chemical exfoliants\n• Always <b>patch test</b> new products on wrist first\n• Introduce one new product at a time\n\nOur Calm & Restore Collection is specially formulated for sensitive skin! ✨"
      ]
    },
    {
      keys: ['anti aging','aging','wrinkle','fine line','collagen','firm','tighten','youthful','youth','age spot'],
      answers: [
        "For anti-aging skincare 🌸\n\n• <b>Retinol</b> — most proven anti-aging ingredient (use at night)\n• <b>Vitamin C</b> — boosts collagen and fights free radicals\n• <b>Peptides</b> — signal skin to produce more collagen\n• <b>SPF daily</b> — 80% of aging is caused by sun damage!\n• <b>Hyaluronic acid</b> — plumps and reduces appearance of lines\n• Stay hydrated and get 7-8 hours of sleep\n\nOur Age-Defying Serum targets wrinkles with 5 active ingredients! ✨"
      ]
    },
    {
      keys: ['sunscreen','spf','sun protection','uv','sun damage','tanning'],
      answers: [
        "Sunscreen is the MOST important skincare step! ☀️\n\n• Use <b>SPF 30 minimum</b> — SPF 50 is ideal\n• Apply <b>every single day</b> — even indoors, even cloudy\n• Reapply every <b>2 hours</b> when outdoors\n• <b>Chemical SPF</b> — lightweight, good under makeup\n• <b>Physical/Mineral SPF</b> — zinc oxide, best for sensitive skin\n• UV rays cause 80% of visible aging!\n\nOur Invisible Shield SPF 50 leaves zero white cast — perfect for all skin tones! ✨"
      ]
    },
    {
      keys: ['vitamin c','vit c','ascorbic acid','brightening serum','glow serum'],
      answers: [
        "Vitamin C is liquid gold for skin! 🌸\n\n• <b>Best used in the morning</b> for antioxidant protection\n• Brightens skin and fades dark spots over 4-8 weeks\n• Boosts collagen production — firmer skin!\n• Apply BEFORE moisturizer and SPF\n• Store in a cool, dark place — Vitamin C is sensitive to light\n• Start with 10% concentration if you're new to it\n\nOur Luminous Glow Serum has stabilized 15% Vitamin C for maximum results! ✨"
      ]
    },
    {
      keys: ['niacinamide','niacin','vitamin b3'],
      answers: [
        "Niacinamide is a skincare superstar! 🌸\n\n• Controls <b>excess oil</b> — great for oily skin\n• Minimizes appearance of <b>pores</b>\n• Fades <b>dark spots</b> and evens skin tone\n• Strengthens <b>skin barrier</b>\n• Reduces <b>redness and inflammation</b>\n• Suitable for <b>all skin types</b> — even sensitive!\n• Can be used morning and night\n\nOur Clarity Serum contains 10% Niacinamide for transformative results! ✨"
      ]
    },
    {
      keys: ['retinol','retinoid','retin','tretinoin'],
      answers: [
        "Retinol — the gold standard of skincare! 🌸\n\n• <b>Use only at night</b> — sun breaks it down\n• Start with <b>low concentration</b> (0.025% or 0.05%)\n• Apply to dry skin — reduces irritation\n• Begin <b>2-3 nights per week</b>, then gradually increase\n• <b>Always use SPF</b> the next morning — skin is more sensitive\n• Expect 3-6 months to see full results\n• Not for pregnant women — consult doctor first\n\nOur Youth Renew Serum has encapsulated retinol for gentler results! ✨"
      ]
    },
    {
      keys: ['hyaluronic acid','ha serum','hydrating serum'],
      answers: [
        "Hyaluronic Acid — nature's best moisturizer! 🌸\n\n• Holds <b>1000x its weight</b> in water!\n• Apply to <b>damp skin</b> for maximum hydration\n• Plumps fine lines and leaves skin dewy\n• Suitable for <b>all skin types</b> including oily!\n• Lightweight — no greasy feeling\n• Great to use <b>morning and night</b>\n\nOur Aqua Plump Serum has triple-weight Hyaluronic Acid for deep hydration! ✨"
      ]
    },
    {
      keys: ['cleanser','face wash','cleansing','clean face','wash face'],
      answers: [
        "Choosing the right cleanser 🌸\n\n• <b>Oily/Acne</b> ➔ Foaming or gel cleanser with salicylic acid\n• <b>Dry skin</b> ➔ Cream or milk cleanser\n• <b>Sensitive</b> ➔ Fragrance-free micellar water or gentle foam\n• <b>Normal/Combo</b> ➔ Gentle foaming cleanser\n\n• Cleanse <b>twice daily</b> — morning and night\n• Use <b>lukewarm water</b> — hot water strips skin\n• Pat dry gently, don't rub!\n\nOur Petal Soft Cleanser works beautifully for all skin types! ✨"
      ]
    },
    {
      keys: ['toner','toning','after cleanser','ph balance'],
      answers: [
        "Why use a toner? 🌸\n\n• Restores skin's <b>pH balance</b> after cleansing\n• Prepares skin to <b>absorb serums better</b>\n• Adds a layer of <b>hydration</b>\n• <b>Exfoliating toners</b> (AHA/BHA) remove dead skin\n• <b>Hydrating toners</b> — best for dry/sensitive skin\n• Apply with cotton pad or pat directly with hands\n\nOur Rose Water Balancing Toner is loved by thousands of customers! ✨"
      ]
    },
    {
      keys: ['moisturizer','cream','lotion','hydrate','moisturise','moisturize'],
      answers: [
        "The right moisturizer for your skin 🌸\n\n• <b>Oily skin</b> ➔ Lightweight gel moisturizer\n• <b>Dry skin</b> ➔ Rich cream with ceramides or shea butter\n• <b>Sensitive</b> ➔ Fragrance-free soothing cream\n• <b>Normal</b> ➔ Any balanced lotion works!\n\n• Apply within <b>60 seconds</b> of washing face\n• Use morning AND night — different textures are fine\n• Don't skip moisturizer — ALL skin types need it!\n\nOur Hydra-Boost range has a moisturizer for every skin type! ✨"
      ]
    },
    {
      keys: ['eye cream','eye area','dark circle','puffy eye','eye bag','under eye'],
      answers: [
        "Caring for the delicate eye area 🌸\n\n• Skin around eyes is <b>10x thinner</b> than the rest of face\n• Use <b>ring finger</b> to apply — it applies lightest pressure\n• <b>Pat, never rub</b> around the eye area\n• For <b>dark circles</b>: caffeine, vitamin K, retinol eye cream\n• For <b>puffiness</b>: store eye cream in fridge, apply cold\n• For <b>fine lines</b>: peptide eye cream + stay hydrated\n• Apply before heavier moisturizer\n\nOur Brightening Eye Elixir targets dark circles and puffiness! ✨"
      ]
    },
    {
      keys: ['mask','face mask','sheet mask','clay mask','overnight mask'],
      answers: [
        "Using face masks effectively 🌸\n\n• <b>Clay mask</b> — deep cleans pores, great for oily/acne skin (1-2x/week)\n• <b>Sheet mask</b> — intensive hydration boost, all skin types\n• <b>Overnight mask</b> — repair and nourish while you sleep\n• <b>Exfoliating mask</b> — removes dead skin for instant glow\n\n• Use masks <b>after cleansing</b>\n• Don't over-mask — 1-3 times per week is enough\n• Follow with moisturizer after any mask\n\nOur Botanical Radiance Mask gives instant glow in just 15 minutes! ✨"
      ]
    },
    {
      keys: ['exfoliate','exfoliation','scrub','aha','bha','glycolic','lactic acid','dead skin'],
      answers: [
        "Exfoliation guide 🌸\n\n<b>Chemical exfoliants (gentler, more effective):</b>\n• <b>AHA</b> (glycolic, lactic) — for dry, dull skin, works on surface\n• <b>BHA</b> (salicylic acid) — for oily/acne skin, goes inside pores\n\n<b>Physical exfoliants:</b>\n• Use gentle scrubs — avoid harsh microbeads\n• Not recommended for sensitive skin\n\n• Exfoliate <b>1-3 times per week</b> only\n• Always <b>moisturize after</b> and use SPF next morning!\n\nOur Gentle Renewal Exfoliant uses a perfect blend of AHA + BHA! ✨"
      ]
    },
    {
      keys: ['serum','which serum','best serum','serum for'],
      answers: [
        "Choosing the right serum 🌸\n\n• <b>Dark spots/Dullness</b> ➔ Vitamin C serum (morning)\n• <b>Acne/Oily/Pores</b> ➔ Niacinamide serum\n• <b>Dryness</b> ➔ Hyaluronic Acid serum\n• <b>Anti-aging</b> ➔ Retinol serum (night only)\n• <b>Redness</b> ➔ Centella asiatica serum\n• <b>All concerns</b> ➔ Peptide serum\n\n• Apply serum <b>before moisturizer</b>\n• Use <b>thin to thick</b> rule for layering products\n\nAura Essence serums are crafted with 95%+ natural botanicals! ✨"
      ]
    },
    {
      keys: ['ingredient','avoid','harmful','bad for skin','toxic','paraben','sulfate','fragrance free'],
      answers: [
        "Ingredients to watch out for 🌸\n\n<b>Best to avoid for sensitive/acne skin:</b>\n• <b>Fragrances</b> — #1 cause of skin irritation\n• <b>Alcohol (denat.)</b> — drying and irritating\n• <b>Sulfates</b> (SLS) — strips natural oils\n• <b>Parabens</b> — controversial preservatives\n• <b>Mineral oil</b> — clogs pores for some skin types\n\n<b>All Aura Essence products are:</b>\n✓ Paraben-free ✓ Sulfate-free ✓ Cruelty-free ✓ Dermatologist tested\n\nWe believe clean beauty is the best beauty! ✨"
      ]
    },
    {
      keys: ['natural','organic','botanical','plant based','herbal','clean beauty'],
      answers: [
        "Natural skincare at Aura Essence 🌸\n\n• All our formulas contain <b>90%+ natural ingredients</b>\n• Key botanicals we use:\n  — <b>Rose water</b> — soothes and hydrates\n  — <b>Aloe vera</b> — calms and heals\n  — <b>Green tea extract</b> — powerful antioxidant\n  — <b>Rosehip oil</b> — regenerates skin cells\n  — <b>Chamomile</b> — reduces redness\n• Every ingredient passes our 3-stage botanical audit\n• 100% cruelty-free and vegan-friendly\n\nNature's wisdom, elevated to luxury! ✨"
      ]
    },
    {
      keys: ['product','collection','what do you sell','what products','recommend product','best product'],
      answers: [
        "Aura Essence product collection 🌸\n\n• 🧴 <b>Petal Soft Cleanser</b> — gentle daily cleanse\n• 🌹 <b>Rose Water Balancing Toner</b> — hydrate & balance\n• ✨ <b>Luminous Glow Serum</b> — Vitamin C brightening\n• 💧 <b>Aqua Plump Serum</b> — Hyaluronic Acid hydration\n• 🌿 <b>Clarity Serum</b> — Niacinamide for pores & oil\n• 🧴 <b>Hydra-Boost Moisturizer</b> — deep moisture\n• ☀️ <b>Invisible Shield SPF 50</b> — daily sun protection\n• 🌙 <b>Youth Renew Serum</b> — retinol anti-aging\n\nScroll to our Collection section to explore all products! ✨"
      ]
    },
    {
      keys: ['price','cost','how much','affordable','expensive','budget'],
      answers: [
        "Aura Essence pricing 🌸\n\n• Our products are positioned as <b>affordable luxury</b>\n• Premium ingredients at fair prices\n• We believe beautiful skin shouldn't break the bank\n• Range from entry-level serums to full luxury sets\n\n📢 Contact us directly on <b>WhatsApp</b> for:\n• Current prices and promotions\n• Bundle deals and discounts\n• Personalized product recommendations\n\nClick the WhatsApp button in the bottom-right corner! 💬 ✨"
      ]
    },
    {
      keys: ['order','buy','purchase','shop','how to buy','delivery','shipping'],
      answers: [
        "How to order from Aura Essence 🌸\n\n1️⃣ Browse our <b>collection</b> on this website\n2️⃣ Click the <b>WhatsApp button</b> (bottom right)\n3️⃣ Tell us which product you want\n4️⃣ We'll confirm your order and arrange delivery\n\n🚚 <b>Delivery available</b> across Pakistan\n📦 Carefully packaged with love\n🔄 Easy returns if you're not satisfied\n\nOr use our <b>WhatsApp button</b> to chat with us now! ✨"
      ]
    },
    {
      keys: ['whatsapp','contact','reach','call','support','help','talk to'],
      answers: [
        "We'd love to hear from you! 🌸\n\nClick the <b>green WhatsApp button</b> in the bottom-right corner of your screen to chat with us directly!\n\nOur team is available to help with:\n• Product recommendations for your skin type\n• Order placement and delivery\n• Skincare questions and advice\n• Returns and after-sale support\n\nWe typically reply within a few hours. We can't wait to help you glow! ✨"
      ]
    },
    {
      keys: ['lip','lips','lip care','lip balm','chapped lip'],
      answers: [
        "Lip care essentials 🌸\n\n• <b>Exfoliate lips</b> gently with a sugar scrub weekly\n• Apply <b>lip balm</b> throughout the day — especially in dry weather\n• Look for <b>shea butter, beeswax, or vitamin E</b> in lip balms\n• Stay <b>hydrated</b> — dry lips often mean dehydration\n• Avoid licking your lips — makes them drier!\n• Apply lip balm <b>before lipstick</b> for a smooth base\n\nSoft, nourished lips are the perfect finishing touch! ✨"
      ]
    },
    {
      keys: ['diet','food','eat','drink','water','vitamin','nutrition','healthy'],
      answers: [
        "Beauty starts from within 🌸\n\n<b>Best foods for glowing skin:</b>\n• 🥑 Avocado — healthy fats for soft skin\n• 🍓 Berries — antioxidants fight aging\n• 🐟 Salmon — omega-3 for supple skin\n• 🍅 Tomatoes — lycopene protects from sun\n• 🌾 Brown rice — low glycemic for clear skin\n\n<b>Lifestyle tips:</b>\n• Drink 8+ glasses of water daily\n• Sleep 7-8 hours — skin repairs overnight!\n• Reduce sugar — it breaks down collagen\n• Manage stress — it triggers breakouts\n\nBeauty is a lifestyle, not just a product! ✨"
      ]
    },
    {
      keys: ['aura essence','about','brand','company','who are you','what is aura'],
      answers: [
        "About Aura Essence 🌸\n\nAura Essence is a <b>luxury botanical skincare brand</b> dedicated to revealing your skin's natural radiance.\n\n• 🌿 Founded on the belief that <b>nature heals best</b>\n• 🧪 All formulas pass a <b>3-stage botanical audit</b>\n• ✨ <b>Cruelty-free</b> and dermatologist tested\n• 🌹 90%+ natural ingredients in every product\n• 💚 Created for <b>all skin types</b> and tones\n\nOur mission: Luxury skincare that's honest, effective, and beautifully crafted — for you. ✨"
      ]
    },
    {
      keys: ['thank','thanks','thankyou','thank you','great','amazing','helpful','wonderful','perfect','love it'],
      answers: [
        "You're so welcome! 🌸 It's my pleasure to help you on your skincare journey. Remember — beautiful skin takes consistency and love. You've got this! ✨ Feel free to ask anything else anytime!",
        "Aww, thank you! 🌸 Your glowing skin is all the thanks I need! Don't hesitate to come back with more questions. Aura Essence is always here for you! ✨"
      ]
    },
    {
      keys: ['bye','goodbye','see you','later','take care','good night','good bye'],
      answers: [
        "Goodbye and take care! 🌸 Remember to drink your water, apply your SPF, and love the skin you're in. Come back anytime! ✨",
        "See you soon! 🌸 Your skin is in good hands — keep up your routine and it will thank you! ✨"
      ]
    }
  ];

  // Helper local fallback response builder
  function getLocalReply(userMsg) {
    const msg = userMsg.toLowerCase().trim();
    let best = null;
    let bestScore = 0;
    for (const item of KB) {
      let score = 0;
      for (const key of item.keys) {
        if (msg.includes(key)) score += key.length;
      }
      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    }
    if (best) {
      const arr = best.answers;
      return arr[Math.floor(Math.random() * arr.length)];
    }
    return "That's a wonderful question! 🌸 To get the most personalized advice and detailed product recommendations, click the WhatsApp button on the bottom-right to chat with our skincare experts directly! ✨";
  }

  // CSS Styles injection
  const cssStyles = `
    .ae-chat-trigger {
      position: fixed;
      bottom: 32px;
      left: 32px;
      z-index: 9001;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 10px;
    }
    .ae-chat-btn {
      width: 62px;
      height: 62px;
      background: linear-gradient(135deg, #d4637a, #e8a0b0);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      border: none;
      box-shadow: 0 6px 28px rgba(212,99,122,0.45);
      transition: all 0.3s cubic-bezier(0.34,1.56,0.64,1);
      position: relative;
      flex-shrink: 0;
      padding: 0;
    }
    .ae-chat-btn:hover {
      transform: scale(1.12) translateY(-3px);
      box-shadow: 0 12px 36px rgba(212,99,122,0.55);
    }
    .ae-chat-btn svg {
      width: 28px;
      height: 28px;
      fill: #fff;
    }
    .ae-chat-btn::before {
      content: '';
      position: absolute;
      inset: -4px;
      border-radius: 50%;
      border: 2px solid rgba(212,99,122,0.45);
      animation: aePulse 2.2s ease-out infinite;
    }
    .ae-chat-btn::after {
      content: '';
      position: absolute;
      inset: -4px;
      border-radius: 50%;
      border: 2px solid rgba(212,99,122,0.25);
      animation: aePulse 2.2s ease-out infinite 0.7s;
    }
    @keyframes aePulse {
      0%   { transform: scale(1); opacity: 1; }
      100% { transform: scale(1.7); opacity: 0; }
    }
    .ae-chat-label {
      background: #2d1f26;
      color: #f5d6de;
      font-family: 'DM Sans', sans-serif;
      font-size: 0.74rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      padding: 7px 14px;
      border-radius: 20px;
      white-space: nowrap;
      box-shadow: 0 4px 18px rgba(45,31,38,0.22);
      margin-left: 4px;
      border: 1px solid rgba(212,99,122,0.3);
    }
    .ae-chat-dot {
      position: absolute;
      top: 4px;
      right: 4px;
      width: 13px;
      height: 13px;
      background: #25D366;
      border-radius: 50%;
      border: 2px solid #fff;
      animation: aeDotBlink 2s ease-in-out infinite;
    }
    @keyframes aeDotBlink { 0%,100%{opacity:1} 50%{opacity:0.35} }

    .ae-chat-window {
      position: fixed;
      bottom: 110px;
      left: 32px;
      width: 360px;
      max-width: calc(100vw - 48px);
      background: #fff9fb;
      border-radius: 22px;
      box-shadow: 0 20px 60px rgba(45,31,38,0.18), 0 0 0 1px rgba(212,99,122,0.1);
      z-index: 9002;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transform-origin: bottom left;
      transform: scale(0) translateY(20px);
      opacity: 0;
      transition: transform 0.35s cubic-bezier(0.34,1.56,0.64,1), opacity 0.25s ease;
      pointer-events: none;
      max-height: 520px;
    }
    .ae-chat-window.open {
      transform: scale(1) translateY(0);
      opacity: 1;
      pointer-events: all;
    }

    .ae-chat-header {
      background: linear-gradient(135deg, #d4637a 0%, #c4506a 100%);
      padding: 18px 20px 14px;
      display: flex;
      align-items: center;
      gap: 12px;
      position: relative;
    }
    .ae-chat-avatar {
      width: 42px;
      height: 42px;
      background: rgba(255,255,255,0.2);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      flex-shrink: 0;
    }
    .ae-chat-header-info { flex: 1; }
    .ae-chat-header-name {
      font-family: 'Cormorant Garamond', serif;
      font-size: 1.05rem;
      font-weight: 700;
      color: #fff;
      letter-spacing: 0.02em;
    }
    .ae-chat-header-status {
      font-family: 'DM Sans', sans-serif;
      font-size: 0.72rem;
      color: rgba(255,255,255,0.82);
      display: flex;
      align-items: center;
      gap: 5px;
      margin-top: 2px;
    }
    .ae-status-dot { width: 7px; height: 7px; background: #a8f0c0; border-radius: 50%; display: inline-block; animation: aeDotBlink 2s infinite; }
    .ae-chat-close {
      background: rgba(255,255,255,0.18);
      border: none;
      width: 30px; height: 30px;
      border-radius: 50%;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      color: #fff;
      font-size: 16px;
      transition: background 0.2s;
      padding: 0;
    }
    .ae-chat-close:hover { background: rgba(255,255,255,0.3); }

    .ae-chat-messages {
      flex: 1;
      overflow-y: auto;
      padding: 18px 16px 10px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-height: 220px;
      max-height: 300px;
      scroll-behavior: smooth;
    }
    .ae-chat-messages::-webkit-scrollbar { width: 4px; }
    .ae-chat-messages::-webkit-scrollbar-track { background: transparent; }
    .ae-chat-messages::-webkit-scrollbar-thumb { background: rgba(212,99,122,0.25); border-radius: 4px; }

    .ae-msg { display: flex; gap: 8px; align-items: flex-end; max-width: 100%; }
    .ae-msg.user { flex-direction: row-reverse; }
    .ae-msg-bubble {
      max-width: 78%;
      padding: 10px 14px;
      border-radius: 18px;
      font-family: 'DM Sans', sans-serif;
      font-size: 0.84rem;
      line-height: 1.5;
      word-break: break-word;
    }
    .ae-msg.bot .ae-msg-bubble {
      background: #f8eef1;
      color: #3a1f2a;
      border-bottom-left-radius: 5px;
    }
    .ae-msg.user .ae-msg-bubble {
      background: linear-gradient(135deg, #d4637a, #c4506a);
      color: #fff;
      border-bottom-right-radius: 5px;
    }
    .ae-msg-icon {
      width: 28px; height: 28px;
      background: linear-gradient(135deg, #d4637a, #e8a0b0);
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 13px;
      flex-shrink: 0;
    }
    .ae-msg.user .ae-msg-icon { background: #ecdde1; }

    .ae-typing .ae-msg-bubble { background: #f8eef1; padding: 14px 18px; }
    .ae-typing-dots { display: flex; gap: 5px; align-items: center; }
    .ae-typing-dots span {
      width: 7px; height: 7px;
      background: #d4637a;
      border-radius: 50%;
      animation: aeTyping 1.2s ease-in-out infinite;
    }
    .ae-typing-dots span:nth-child(2) { animation-delay: 0.2s; }
    .ae-typing-dots span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes aeTyping { 0%,80%,100%{transform:translateY(0);opacity:0.5} 40%{transform:translateY(-6px);opacity:1} }

    .ae-quick-replies {
      padding: 6px 16px 10px;
      display: flex;
      gap: 7px;
      flex-wrap: wrap;
      overflow-x: auto;
    }
    .ae-quick-replies::-webkit-scrollbar { display: none; }
    .ae-quick-btn {
      background: #fff;
      border: 1.5px solid #e8a0b0;
      color: #d4637a;
      font-family: 'DM Sans', sans-serif;
      font-size: 0.73rem;
      font-weight: 600;
      padding: 6px 12px;
      border-radius: 20px;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.2s;
      letter-spacing: 0.01em;
    }
    .ae-quick-btn:hover { background: #d4637a; color: #fff; border-color: #d4637a; }

    .ae-chat-input-row {
      padding: 10px 14px 14px;
      display: flex;
      gap: 8px;
      align-items: flex-end;
      border-top: 1px solid rgba(212,99,122,0.1);
      background: #fff;
    }
    .ae-chat-input {
      flex: 1;
      border: 1.5px solid #f0cdd6;
      border-radius: 14px;
      padding: 10px 14px;
      font-family: 'DM Sans', sans-serif;
      font-size: 0.84rem;
      color: #3a1f2a;
      background: #fff9fb;
      outline: none;
      resize: none;
      max-height: 100px;
      line-height: 1.5;
      transition: border-color 0.2s;
    }
    .ae-chat-input:focus { border-color: #d4637a; }
    .ae-chat-input::placeholder { color: #c9a0ab; }
    .ae-chat-send {
      width: 40px; height: 40px;
      background: linear-gradient(135deg, #d4637a, #c4506a);
      border: none;
      border-radius: 12px;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      transition: all 0.2s;
      flex-shrink: 0;
      padding: 0;
    }
    .ae-chat-send:hover { transform: scale(1.08); box-shadow: 0 4px 14px rgba(212,99,122,0.4); }
    .ae-chat-send:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
    .ae-chat-send svg { width: 18px; height: 18px; fill: #fff; }

    .ae-powered {
      text-align: center;
      font-family: 'DM Sans', sans-serif;
      font-size: 0.65rem;
      color: #c9a0ab;
      padding: 0 0 10px;
      letter-spacing: 0.03em;
    }
  `;

  // HTML Structure of Chat Trigger and Window
  const chatHTML = `
    <!-- Chat Trigger -->
    <div class="ae-chat-trigger">
      <div style="display:flex;align-items:center;gap:0">
        <button class="ae-chat-btn" id="ae-chat-trigger" onclick="aeToggleChat()" aria-label="Open AI Skincare Advisor">
          <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/></svg>
          <span class="ae-chat-dot"></span>
        </button>
        <span class="ae-chat-label">✨ AI Skin Advisor</span>
      </div>
    </div>

    <!-- Chat Window -->
    <div class="ae-chat-window" id="ae-chat-window">
      <div class="ae-chat-header">
        <div class="ae-chat-avatar">🌸</div>
        <div class="ae-chat-header-info">
          <div class="ae-chat-header-name">Aura Advisor</div>
          <div class="ae-chat-header-status"><span class="ae-status-dot"></span> Online &middot; Skincare AI</div>
        </div>
        <button class="ae-chat-close" onclick="aeToggleChat()">✕</button>
      </div>

      <div class="ae-chat-messages" id="ae-messages"></div>

      <div class="ae-quick-replies" id="ae-quick-replies">
        <button class="ae-quick-btn" onclick="aeSendQuick('What skincare routine suits my skin type?')">My skin routine</button>
        <button class="ae-quick-btn" onclick="aeSendQuick('What ingredients should I avoid for sensitive skin?')">Sensitive skin</button>
        <button class="ae-quick-btn" onclick="aeSendQuick('How can I reduce dark spots naturally?')">Dark spots</button>
        <button class="ae-quick-btn" onclick="aeSendQuick('Best moisturizer for dry skin?')">Moisturizer tips</button>
      </div>

      <div class="ae-chat-input-row">
        <textarea class="ae-chat-input" id="ae-input" placeholder="Ask about skincare..." rows="1" onkeydown="aeHandleKey(event)" oninput="aeAutoResize(this)"></textarea>
        <button class="ae-chat-send" id="ae-send-btn" onclick="aeSend()">
          <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
        </button>
      </div>
      <div class="ae-powered">Powered by Groq AI &bull; Aura Essence</div>
    </div>
  `;

  // Initialize UI elements when page loads
  function initChat() {
    // 1. Inject Styles
    const styleEl = document.createElement('style');
    styleEl.innerHTML = cssStyles;
    document.head.appendChild(styleEl);

    // 2. Inject HTML
    const chatContainer = document.createElement('div');
    chatContainer.innerHTML = chatHTML;
    document.body.appendChild(chatContainer);

    // 3. Load Chat History and Window State
   // 3. Load Chat History and Window State
   loadState();

   // 4. If we just came back from a successful login, auto-open the chat
   if (aeIsLoggedIn() && sessionStorage.getItem(AUTO_OPEN_KEY) === 'true') {
     sessionStorage.removeItem(AUTO_OPEN_KEY);
     setTimeout(() => { window.aeToggleChat(); }, 300);
   }
 }

  // Session Storage Management for State Persistence
  let messages = []; // Array of { role: 'user'|'model', text: string }
  let aeIsOpen = false;
  let aeIsTyping = false;

  function loadState() {
    // Restore window state
    const openState = sessionStorage.getItem('ae_chat_open');
    if (openState === 'true') {
      aeIsOpen = true;
      document.getElementById('ae-chat-window').classList.add('open');
    }

    // Restore message history
    const storedMessages = sessionStorage.getItem('ae_chat_messages');
    if (storedMessages) {
      messages = JSON.parse(storedMessages);
      messages.forEach(msg => {
        if (msg.role === 'user') {
          renderUserMessage(msg.text);
        } else {
          renderBotMessage(msg.text);
        }
      });
      // Hide quick replies if there is conversation history
      if (messages.length > 0) {
        const qr = document.getElementById('ae-quick-replies');
        if (qr) qr.style.display = 'none';
      }
    } else {
      // First-time greeting
      // Do not add to messages array initially to avoid polluting session storage with empty chats
    }
  }

  function saveState() {
    sessionStorage.setItem('ae_chat_open', aeIsOpen ? 'true' : 'false');
    sessionStorage.setItem('ae_chat_messages', JSON.stringify(messages));
  }

  // Global functions exposed to window for HTML events
  // window.aeToggleChat = function() {
  //   aeIsOpen = !aeIsOpen;
  //   const win = document.getElementById('ae-chat-window');
  //   win.classList.toggle('open', aeIsOpen);
  //   saveState();

  window.aeToggleChat = function() {
    // Require login before the chat can be opened
    if (!aeIsLoggedIn()) {
      sessionStorage.setItem(REDIRECT_KEY, window.location.href);
      window.location.href = LOGIN_PAGE;
      return;
    }

    aeIsOpen = !aeIsOpen;

    // If opening for the first time without history, show standard welcome greeting
    if (aeIsOpen && messages.length === 0) {
      setTimeout(() => {
        // Double check history hasn't been added in the meantime
        if (messages.length === 0) {
          aeAddBotMessage("Welcome to Aura Essence 🌸 I'm your personal skincare advisor. Whether you have questions about ingredients, routines, or finding the perfect product — I'm here to help. What's on your mind today?");
        }
      }, 400);
    }

    if (aeIsOpen) {
      setTimeout(() => document.getElementById('ae-input').focus(), 350);
    }
  };

  window.aeSendQuick = function(text) {
    document.getElementById('ae-input').value = text;
    window.aeSend();
  };

  window.aeHandleKey = function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      window.aeSend();
    }
  };

  window.aeAutoResize = function(el) {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 100) + 'px';
  };

  window.aeSend = async function() {
    const input = document.getElementById('ae-input');
    const text = input.value.trim();
    if (!text || aeIsTyping) return;

    input.value = '';
    input.style.height = 'auto';

    // Add user message to history & view
    messages.push({ role: 'user', text: text });
    renderUserMessage(text);
    saveState();

    const qr = document.getElementById('ae-quick-replies');
    if (qr) qr.style.display = 'none';

    aeIsTyping = true;
    document.getElementById('ae-send-btn').disabled = true;
    const typingEl = showTypingIndicator();

    try {
      // Call live Groq AI API
      const reply = await getGroqReply(messages);
      typingEl.remove();

      aeAddBotMessage(reply);
    } catch (err) {
      console.warn("Groq API call failed, falling back to local KB. Error:", err);
      // Fallback to local Rule-Based Knowledge Base
      typingEl.remove();
      const fallbackReply = getLocalReply(text);
      aeAddBotMessage(fallbackReply);
    } finally {
      aeIsTyping = false;
      document.getElementById('ae-send-btn').disabled = false;
    }
  };

  // Call the actual Groq API
  async function getGroqReply(history) {
    const recentHistory = history.slice(-10);
    // Format history for OpenAI compatible chat completions
    const messagesToSend = [
      { role: "system", content: SYSTEM_INSTRUCTION }
    ];
    recentHistory.forEach(msg => {
      messagesToSend.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.text
      });
    });

    const url = "https://api.groq.com/openai/v1/chat/completions";
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        messages: messagesToSend
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();
    if (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) {
      let replyText = data.choices[0].message.content;
      
      // Clean up response formatting: replace Markdown bold (**text**) with HTML bold (<b>text</b>)
      replyText = replyText.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
      // Format simple line breaks or bullet points if markdown list exists
      replyText = replyText.replace(/^\*\s(.*)/gm, '• $1');
      return replyText;
    } else {
      throw new Error("Invalid response format from Groq API");
    }
  }

  function aeAddBotMessage(text) {
    messages.push({ role: 'model', text: text });
    renderBotMessage(text);
    saveState();
  }

  function renderUserMessage(text) {
    const msgs = document.getElementById('ae-messages');
    const el = document.createElement('div');
    el.className = 'ae-msg user';
    el.innerHTML = '<div class="ae-msg-icon">👤</div><div class="ae-msg-bubble">' + escapeHTML(text) + '</div>';
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function renderBotMessage(text) {
    const msgs = document.getElementById('ae-messages');
    const el = document.createElement('div');
    el.className = 'ae-msg bot';
    el.innerHTML = '<div class="ae-msg-icon">🌸</div><div class="ae-msg-bubble">' + text.replace(/\n/g, '<br>') + '</div>';
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function showTypingIndicator() {
    const msgs = document.getElementById('ae-messages');
    const el = document.createElement('div');
    el.className = 'ae-msg bot ae-typing';
    el.innerHTML = '<div class="ae-msg-icon">🌸</div><div class="ae-msg-bubble"><div class="ae-typing-dots"><span></span><span></span><span></span></div></div>';
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
    return el;
  }

  function escapeHTML(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // Load chat on document load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChat);
  } else {
    initChat();
  }
})();
