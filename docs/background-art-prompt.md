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
- star-glass: a single five-pointed Christmas tree-topper star made of clear, colourless, transparent glass, one point straight up. It is painted the way an oil painter paints clear glass: the body of the star is almost empty and see-through, so whatever is behind it shows through, and the glass is suggested only by a thin, soft, pale outline and a few loose hand-painted highlight strokes in white and cream along its edges and across one or two arms, with a faint cool grey reflection. The outline is slightly irregular and hand-painted, with soft edges. It is flat and illustrative. No tint, no frosted or solid white fill, no sharp geometric facets, no crisp bevels, no mirror-like or computer-generated highlights
- star-gold: a single five-pointed Christmas tree-topper star glowing warm gold, one point straight up. It is painted loosely and simply, the way a star would be dabbed into a snowy village landscape painting: a slightly irregular hand-painted outline with soft edges, broad thick impasto brushstrokes of burnished gold, amber and creamy yellow, brightest at the centre as if lit from within, and only a gentle hint of a raised centre. It is flat and illustrative. No sharp geometric facets, no crisp bevels, no mirror-like or computer-generated highlights

# Title ribbon prompt

Used to generate `docs/art-source/ui/banner.png`, landscape, transparent background. The title is set on it as live text, so the ribbon itself is blank.

## Prompt

An oil painting of a single wide, horizontal, completely blank banner ribbon made of deep crimson red velvet. The velvet has a soft plush nap with gentle, brushy variations of light and shadow across it, richer and darker in the folds. A narrow band of burnished gold braid runs along its top and bottom edges. The long centre section is flat, straight and level, and takes up about three quarters of the ribbon's width. At each end the ribbon folds back behind itself once and finishes in a swallowtail notch. Style of 1940s-1950s American holiday magazine and billboard advertising illustration: rich, confident oil brushwork on canvas, clearly visible painterly strokes, soft slightly irregular hand-painted edges, not a smooth 3D render and not a vector graphic. Lit by warm amber lamplight from the upper left. The ribbon is centred and spans almost the full width of the picture. It carries no text, letters, numbers, emblems or decoration of any kind. Nothing else in the picture: no cast shadow, no border. Isolated on a fully transparent background.
