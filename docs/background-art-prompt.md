# Background painting prompt

Used to generate `assets/images/background.png`. Portrait, 2:3 (1024 x 1536).

## Prompt

A vertical 2:3 oil painting of a snowy village square on Christmas Eve night, in the style of 1940s-1950s American holiday magazine and billboard advertising illustration: rich, confident oil brushwork on canvas, visible painterly strokes, soft glowing edges, warm and nostalgic. Palette: deep warm crimson red, creamy ivory white, deep forest green, burnished gold, and warm amber lamplight, set against a rich midnight blue-green sky. Snow is painted in creamy whites with warm peach highlights and cool blue-violet shadows, never grey.

Composition, which must be followed closely:
- Centred in the frame stands one large, full, bare evergreen Christmas tree with NO decorations of any kind: no ornaments, no baubles, no lights, no garlands, no star, no topper. Just lush, deep-green layered boughs with a light dusting of snow on the branch tips.
- The tree is a broad, symmetrical cone. Its pointed tip is 30% of the way down from the top edge. Its lowest boughs are 94% of the way down and span about 88% of the image width. The tree fills the lower two thirds of the picture.
- The top 28% of the image is calm, mostly empty night sky with a few soft stars and gentle snowfall. No moon. This area must stay uncluttered because a title is placed over it.
- Behind the tree, on the left and right edges at about 60-72% of the way down, cosy timber and brick cottages with snow-laden roofs, smoking chimneys, and windows glowing warm amber-gold. A small church steeple on one side. Dark pine woods and soft hills behind them.
- Old-fashioned iron street lamps with golden halos near the edges.
- At the base of the tree, a few wrapped presents in red, cream, and green with gold ribbon, resting on deep snow. Soft warm light pools on the snow beneath the tree.
- The bottom 5% is smooth foreground snow.

Mood: festive, generous, glowing from within, like a cherished vintage Christmas advertisement painted by a master illustrator. Strong warm-against-cool contrast. Rich saturated colour, deep shadows, luminous highlights.

Strictly exclude: any text, letters, numbers, logos, brand names, signage, watermarks, signatures, borders or frames; any people, Santa Claus, animals, or vehicles; any bottles or products; any decorations on the tree.

# Ornament painting prompts

Used to generate the paintings in `docs/art-source/ornaments/`, roughly square, transparent background. `tools/prepare_ornaments.py` turns them into the sprites in `assets/images/ornaments/`. Each prompt is the shared text below with one subject line substituted.

## Shared text

An oil painting of {SUBJECT}. Style of 1940s-1950s American holiday magazine and billboard advertising illustration: rich, confident oil brushwork on canvas, clearly visible painterly strokes and dabs of paint, not a smooth 3D render and not a photograph. Lit by warm amber lamplight from the upper left: one soft creamy painted highlight on the upper left, warm reflected glow on the lower right edge, deeper shadow on the lower right. The object is centred, upright, seen straight on, and fills about 75% of the frame. Its surface is completely plain: no pattern, no text, no numbers, no glitter. Nothing else in the picture: no branch, no string, no hand, no cast shadow, no border. Isolated on a fully transparent background.

## Subjects

- red: a single perfectly round glass Christmas tree bauble in deep warm crimson red, with a small burnished gold metal cap and a small gold hanging loop on top
- green: a single perfectly round glass Christmas tree bauble in rich bright emerald green, with a small burnished gold metal cap and a small gold hanging loop on top
- cream: a single perfectly round glass Christmas tree bauble in creamy ivory white with warm peach shading, with a small burnished gold metal cap and a small gold hanging loop on top
- glass: a single perfectly round Christmas tree bauble made of clear, colourless, transparent blown glass, hollow and see-through, with no tint at all, shown by pale silvery-white painted highlights, soft grey reflections and a slightly darker rim, with a small burnished gold metal cap and a small gold hanging loop on top
- star-glass: a single five-pointed Christmas tree-topper star made of clear, colourless, transparent faceted glass, see-through with no tint at all, one point straight up, shown by pale silvery-white highlights along the facet edges and soft grey reflections
- star-gold: a single five-pointed Christmas tree-topper star made of translucent amber-gold faceted glass, glowing warmly from within, one point straight up, with bright creamy highlights along the facet edges
