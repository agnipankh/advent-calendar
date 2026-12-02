/* Advent calendar content. One entry per day, 1–25. Edit freely, then run
   `npm test`: it checks every entry against the limits below.

   day        1 to 25.
   cardImage  The painting shown at the top of the card. Without one, or if
              it fails to load, the card shows the emoji instead.
   imageAlt   What the painting shows, for people who cannot see it.
   title      Card heading.
   emoji      One emoji.
   place      Country or region.
   story      The tradition, in US English, for a reader of about 7 to 9:
              35 to 65 words, no sentence longer than 18 words.
   tryThis    One activity, 8 to 22 words.
   adultHelp  true when the activity needs a grown-up (a flame, a blade, hot
              water or wheels). The activity must then say "grown-up", and
              the card heads it "Try this with a grown-up". */
const ADVENT_DAYS_DATA = {
  days: [
    {
      day: 1,
      cardImage: "assets/images/cards/day-01.jpg",
      imageAlt: "A paper advent calendar with tiny open doors beside a lit candle and a door marked with chalk lines.",
      title: "The First Door",
      emoji: "🚪",
      place: "Germany",
      story: "Advent calendars began in Germany. In the 1800s, some families counted the days to Christmas. Each day they lit a candle or drew a chalk line on a door. Printed calendars came in the early 1900s. Later, they got little doors to open.",
      tryThis: "Draw one tally mark on paper for day one. Or light a candle with a grown-up.",
      adultHelp: true
    },
    {
      day: 2,
      cardImage: "assets/images/cards/day-02.jpg",
      imageAlt: "Red, green, and gold Christmas crackers on a dinner table, one pulled open with a paper crown and a toy drum.",
      title: "Pop Goes the Cracker",
      emoji: "🎉",
      place: "England",
      story: "Christmas crackers are paper tubes that snap when two people pull them apart. A London candy maker named Tom Smith is said to have made the first ones in the 1840s. Inside, you may find a paper crown, a small toy, and a joke.",
      tryThis: "Make a paper crown from scrap paper. Then tell your family one silly joke at dinner.",
      adultHelp: false
    },
    {
      day: 3,
      cardImage: "assets/images/cards/day-03.jpg",
      imageAlt: "A small fir tree in an old-fashioned parlor, hung with red apples, nuts, and lit candles.",
      title: "Bringing the Tree Indoors",
      emoji: "🎄",
      place: "Germany",
      story: "Evergreen trees stay green all winter. Long ago, people saw them as a sign of hope. In Germany, families began to bring trees indoors. They hung apples, nuts, and later candles on them. Today we use electric lights, which are much safer. The idea spread around the world in the 1800s.",
      tryThis: "Hang paper stars or ribbons on a tree or a houseplant. Use things you have at home.",
      adultHelp: false
    },
    {
      day: 4,
      cardImage: "assets/images/cards/day-04.jpg",
      imageAlt: "Bright red poinsettias in clay pots on a windowsill in a Mexican courtyard at dusk.",
      title: "The Christmas Eve Flower",
      emoji: "🌺",
      place: "Mexico",
      story: "The poinsettia grows wild in parts of Mexico. Its name there is Flor de Nochebuena. That means Christmas Eve flower. The bright red parts are leaves, not petals. Today, families put these plants in homes and churches at Christmas.",
      tryThis: "Draw a poinsettia with red and green crayons. Give your picture to someone you love.",
      adultHelp: false
    },
    {
      day: 5,
      cardImage: "assets/images/cards/day-05.jpg",
      imageAlt: "A leather shoe and a wooden clog by a tiled fireplace, with a carrot and some hay.",
      title: "Shoes by the Fireplace",
      emoji: "👞",
      place: "Netherlands",
      story: "In the Netherlands, December 5 is Sinterklaas evening. In the days before, children put a shoe by the fireplace or door. Some add a carrot or hay for the saint's horse. They hope to find a small treat inside. On the big evening, families swap gifts and funny poems.",
      tryThis: "Put a shoe by the door tonight. Tuck in a kind note for someone to find.",
      adultHelp: false
    },
    {
      day: 6,
      cardImage: "assets/images/cards/day-06.jpg",
      imageAlt: "Two red boots on a snowy doorstep, filled with oranges, nuts, gingerbread, and candy.",
      title: "Saint Nicholas Day",
      emoji: "🎅",
      place: "Belgium",
      story: "Saint Nicholas was a bishop who lived long ago in what is now Türkiye. People remember him for helping those in need. On the night of December 5, children in Belgium and Germany leave out shoes or boots. In the morning, they find candy, nuts, or small gifts.",
      tryThis: "Do one secret kind thing today. You could tidy up for someone without being asked.",
      adultHelp: false
    },
    {
      day: 7,
      cardImage: "assets/images/cards/day-07.jpg",
      imageAlt: "Rows of small candles and paper lanterns glowing along a street in Colombia at night.",
      title: "The Night of Little Candles",
      emoji: "🏮",
      place: "Colombia",
      story: "On the night of December 7, families in Colombia light candles together. They call it Día de las Velitas, the Day of the Little Candles. Candles and paper lanterns glow in windows and along the streets. For many people, this night is the start of Christmas.",
      tryThis: "With a grown-up, light a candle at dusk. Or switch on a lantern and enjoy the glow.",
      adultHelp: true
    },
    {
      day: 8,
      cardImage: "assets/images/cards/day-08.jpg",
      imageAlt: "A log burning in a stone fireplace, with a chocolate log cake on the table in front.",
      title: "The Yule Log",
      emoji: "🔥",
      place: "France and Britain",
      story: "Yule is an old name for midwinter in northern Europe. For hundreds of years, families in Britain and France burned a big log in the fireplace at Christmas. Some saved a piece for good luck. Today, people in France eat a bûche de Noël. It is a cake shaped like a log.",
      tryThis: "Decorate a plain cake or a bread roll so it looks like a little log.",
      adultHelp: false
    },
    {
      day: 9,
      cardImage: "assets/images/cards/day-09.jpg",
      imageAlt: "A white sponge cake with whipped cream and red strawberries, with snow outside the window.",
      title: "Strawberry Christmas Cake",
      emoji: "🍰",
      place: "Japan",
      story: "In Japan, Christmas is not a public holiday. Many families still enjoy a special treat. It is a light sponge cake with whipped cream and bright red strawberries. The red and white colors look cheerful. Families share the cake around December 24 or 25.",
      tryThis: "Share some strawberries with your family today. Or pick another red and white treat.",
      adultHelp: false
    },
    {
      day: 10,
      cardImage: "assets/images/cards/day-10.jpg",
      imageAlt: "A smiling old woman in a shawl flying on a broom over snowy rooftops under the stars.",
      title: "La Befana and Her Broom",
      emoji: "🧹",
      place: "Italy",
      story: "In Italy, children wait for a kind old woman called La Befana. The story says she flies on a broom on the night of January 5. Long ago, she missed her chance to follow the Wise Men. Now she visits every house and fills stockings with candy.",
      tryThis: "Draw La Befana on her broom. Where do you think she will fly tonight?",
      adultHelp: false
    },
    {
      day: 11,
      cardImage: "assets/images/cards/day-11.jpg",
      imageAlt: "A small red sauna cabin with a glowing window in a snowy forest beside a frozen lake.",
      title: "A Warm Christmas Sauna",
      emoji: "🧖",
      place: "Finland",
      story: "A sauna is a small, very warm room where people sit to relax. Saunas are a big part of life in Finland. Many families take a sauna on the afternoon of Christmas Eve. They get clean, warm, and calm before Christmas begins. Later, they share a quiet meal.",
      tryThis: "Ask a grown-up for a warm bath or shower tonight. Then get cozy in your pajamas.",
      adultHelp: true
    },
    {
      day: 12,
      cardImage: "assets/images/cards/day-12.jpg",
      imageAlt: "A red shoe with a wrapped treat on a snowy windowsill, beside books and a candle, under green northern lights.",
      title: "Yule Lads and Christmas Books",
      emoji: "🧦",
      place: "Iceland",
      story: "In Iceland, thirteen tricky Yule Lads visit before Christmas. The first one comes on December 12. Children leave a shoe on the windowsill and hope for a small treat. Books are favorite gifts on Christmas Eve. So many new books come out that people call it Jólabókaflóð, the Christmas book flood.",
      tryThis: "Pick a book you love. Read some of it out loud to someone tonight.",
      adultHelp: false
    },
    {
      day: 13,
      cardImage: "assets/images/cards/day-13.jpg",
      imageAlt: "A leafy crown of lit candles beside a plate of golden saffron buns and a white gown with a red sash.",
      title: "Saint Lucia's Crown of Light",
      emoji: "👑",
      place: "Sweden",
      story: "December 13 is Saint Lucia Day in Sweden. It is a festival of light in the darkest part of the year. One girl leads a parade in a white gown and a crown of candles. Today the candles are often battery lights, which are safer. Everyone sings and eats golden saffron buns.",
      tryThis: "Make a paper crown and draw yellow lights on it. Wear it and sing a song together.",
      adultHelp: false
    },
    {
      day: 14,
      cardImage: "assets/images/cards/day-14.jpg",
      imageAlt: "A stone church on a green hillside at sunrise, with people in white walking to it and a curved stick and ball in the grass.",
      title: "Genna and the Ganna Game",
      emoji: "🏑",
      place: "Ethiopia",
      story: "In Ethiopia, Christmas is called Genna. It falls on January 7 because the church there uses an older calendar. Many people dress in white and go to church before sunrise. In many villages, boys and men then play a game called ganna. It is a bit like field hockey.",
      tryThis: "Outside, roll a soft ball along the ground with a stick. Keep the stick low and give everyone room.",
      adultHelp: false
    },
    {
      day: 15,
      cardImage: "assets/images/cards/day-15.jpg",
      imageAlt: "A decorated Christmas tree on a sunny beach, with a surfboard wrapped in tinsel and a picnic blanket.",
      title: "Christmas in the Summer Sun",
      emoji: "🌞",
      place: "Australia",
      story: "In Australia, December is the start of summer. Christmas there looks very different from snowy pictures. Many families go to the beach, have a barbecue, or eat a cold lunch outside. Some hang tinsel on surfboards. Santa may even swap his warm coat for shorts.",
      tryThis: "Draw yourself having Christmas at the beach. Add sunglasses or a swimsuit.",
      adultHelp: false
    },
    {
      day: 16,
      cardImage: "assets/images/cards/day-16.jpg",
      imageAlt: "A bright star-shaped piñata hanging over a courtyard at night, with paper lanterns and paper flags.",
      title: "Nine Nights of Las Posadas",
      emoji: "🏠",
      place: "Mexico",
      story: "Las Posadas start on December 16 and last nine nights. Neighbors walk together and sing. They act out Mary and Joseph looking for a place to stay. Each night ends with a party at one home. Children often break a piñata filled with candy.",
      tryThis: "Sing a song you love with your family. Walk through your home or around the block as you sing.",
      adultHelp: false
    },
    {
      day: 17,
      cardImage: "assets/images/cards/day-17.jpg",
      imageAlt: "Glowing star lanterns in many colors hanging in the windows and across a street at dusk.",
      title: "Parol Star Lanterns",
      emoji: "⭐",
      place: "Philippines",
      story: "In the Philippines, star lanterns called parols hang in windows and streets at Christmas. Long ago, people made them from bamboo and paper. Many now glow with colorful lights. The parol stands for the star in the Christmas story. It shines to guide people home.",
      tryThis: "Cut a star from paper and decorate it. Then hang it in a window.",
      adultHelp: false
    },
    {
      day: 18,
      cardImage: "assets/images/cards/day-18.jpg",
      imageAlt: "A pair of red and white roller skates on a stone street in front of a white church, with children skating behind.",
      title: "Skating to Early Church",
      emoji: "⛪",
      place: "Venezuela",
      story: "In Caracas, Venezuela, people go to church early in the morning for nine days before Christmas. Since the 1950s, many have gone on roller skates. Fewer people skate now, and most stay on streets near home. But skating still makes the trip to church feel like a party.",
      tryThis: "Go for a walk, bike ride, or skate with a grown-up. Wear a helmet on wheels.",
      adultHelp: true
    },
    {
      day: 19,
      cardImage: "assets/images/cards/day-19.jpg",
      imageAlt: "A Christmas tree hung with silver spider-web ornaments, shining in the morning light.",
      title: "The Spider Web Tree",
      emoji: "✨",
      place: "Ukraine",
      story: "In Ukraine, people hang spider and web ornaments on Christmas trees. An old tale tells of a poor family with a bare tree. On Christmas morning, they woke to find it covered in spider webs. The webs shone like silver in the sunrise. Many people say these ornaments bring good luck.",
      tryThis: "Make a tiny web from string or silver paper. Hang it on a tree or plant.",
      adultHelp: false
    },
    {
      day: 20,
      cardImage: "assets/images/cards/day-20.jpg",
      imageAlt: "Paper star lanterns glowing in a mango tree and on the porch of a house on a warm night.",
      title: "Stars and Mango Trees",
      emoji: "🌴",
      place: "India",
      story: "Many Christians in India welcome Christmas with bright star lanterns and lights. This is common in places like Goa and Kerala. Pine trees are hard to find there. So in some villages, families decorate a mango or banana tree. Many also share sweets and go to church at midnight.",
      tryThis: "Decorate a plant or a low branch outside with paper stars, leaves, or ribbons.",
      adultHelp: false
    },
    {
      day: 21,
      cardImage: "assets/images/cards/day-21.jpg",
      imageAlt: "People sitting around a bonfire ringed with candles on a snowy hill as the sun sets.",
      title: "The Longest Night",
      emoji: "🌅",
      place: "Around the world",
      story: "The winter solstice comes around December 21 in the northern half of the world. It is the shortest day and longest night of the year. For ages, people have marked it with fires, candles, and feasts. In the southern half of the world, it is the longest day of summer.",
      tryThis: "At sunset, watch the sky change color. Never look right at the sun. Write down the time.",
      adultHelp: false
    },
    {
      day: 22,
      cardImage: "assets/images/cards/day-22.jpg",
      imageAlt: "A Christmas Eve table with pierogi, a thin white wafer, and one empty place, with the first star in the window.",
      title: "The First Star Supper",
      emoji: "🥟",
      place: "Poland",
      story: "In Poland, Christmas Eve supper is called Wigilia. It begins when the first star shows in the evening sky. Families set one extra place at the table for a surprise guest. They eat dishes with no meat, such as pierogi dumplings. They also share a thin wafer and wish each other well.",
      tryThis: "Look for the first star tonight. Make a wish for someone else.",
      adultHelp: false
    },
    {
      day: 23,
      cardImage: "assets/images/cards/day-23.jpg",
      imageAlt: "People, animals, and a church carved from large red radishes on a market table at night.",
      title: "Night of the Radishes",
      emoji: "🥕",
      place: "Mexico",
      story: "Every December 23, the city of Oaxaca in Mexico holds the Night of the Radishes. In Spanish it is Noche de Rábanos. Artists carve giant radishes into people, animals, and Christmas scenes. Crowds line up to see them. The carvings last only one evening before they wilt.",
      tryThis: "With a grown-up, shape a little animal from a radish, potato, or carrot. Let them do the cutting.",
      adultHelp: true
    },
    {
      day: 24,
      cardImage: "assets/images/cards/day-24.jpg",
      imageAlt: "A family eating dinner by candlelight, seen through a snowy window, with gifts and a small tree.",
      title: "Christmas Eve Around the World",
      emoji: "🎁",
      place: "Around the world",
      story: "In many countries, the big night is December 24, not December 25. Germany, Poland, Sweden, and Mexico are some of them. Families share a special meal and sing. Many go to church and open gifts. It is a night to be together and to think of people far away.",
      tryThis: "Call or write to someone far away. Tell them one thing you like about them.",
      adultHelp: false
    },
    {
      day: 25,
      cardImage: "assets/images/cards/day-25.jpg",
      imageAlt: "A golden Christmas bell with a red ribbon and holly, with candles and falling snow.",
      title: "Merry Christmas!",
      emoji: "🔔",
      place: "Around the world",
      story: "Merry Christmas! You might celebrate with a big meal, a quiet candle, or a long walk with family and friends. We hope this day brings you warmth and joy. May your home be full of kindness, laughter, and peace.",
      tryThis: "Give someone a warm hug or a handwritten Merry Christmas note. Share the cheer!",
      adultHelp: false
    }
  ]
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = ADVENT_DAYS_DATA;
} else {
  window.ADVENT_DAYS_DATA = ADVENT_DAYS_DATA;
}
