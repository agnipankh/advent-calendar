/* Advent calendar content. One entry per day, 1–25. Edit freely:
   title/story/tryThis are plain text. cardImage is the painting shown at
   the top of the card; without one the card shows the emoji instead. */
const ADVENT_DAYS_DATA = {
  days: [
    {
      day: 1,
      cardImage: "assets/images/cards/day-01.jpg",
      title: "The First Door",
      emoji: "🚪",
      place: "Germany",
      story: "Advent calendars began in Germany. In the 1800s, some Lutheran families counted the days to Christmas by lighting a candle or drawing a chalk line on a door each day. Printed calendars with little doors to open appeared in the early 1900s.",
      tryThis: "Draw a small chalk line or light a candle safely to mark today as the first day of counting."
    },
    {
      day: 2,
      cardImage: "assets/images/cards/day-02.jpg",
      title: "Pop Goes the Cracker",
      emoji: "🎉",
      place: "England",
      story: "Christmas crackers are paper tubes that make a snap when two people pull them apart. They are traditionally credited to a London sweet-maker in the 1840s, who added the bang to his wrapped sweets. Inside, families often find a paper crown, a small toy, and a joke.",
      tryThis: "Make a paper crown from scrap paper and tell your family one silly joke at dinner."
    },
    {
      day: 3,
      cardImage: "assets/images/cards/day-03.jpg",
      title: "Bringing the Tree Indoors",
      emoji: "🎄",
      place: "Germany",
      story: "Evergreen trees stay green all winter, so people long ago saw them as signs of hope. Indoor Christmas trees became a custom in German lands, often decorated with apples, nuts, and candles. In the 1840s, the idea became popular in Britain and then spread much further.",
      tryThis: "Decorate a tree or a houseplant with paper stars, ribbons, or anything you already have at home."
    },
    {
      day: 4,
      cardImage: "assets/images/cards/day-04.jpg",
      title: "The Christmas Eve Flower",
      emoji: "🌺",
      place: "Mexico",
      story: "The poinsettia grows wild in parts of Mexico, where it is called Flor de Nochebuena, meaning Christmas Eve flower. Its bright red colour comes from leaves, not petals. Many families now put these plants in homes and churches to brighten the winter season.",
      tryThis: "Draw a poinsettia using red and green crayons, then give the picture to someone you love."
    },
    {
      day: 5,
      cardImage: "assets/images/cards/day-05.jpg",
      title: "Shoes by the Fireplace",
      emoji: "👞",
      place: "Netherlands",
      story: "In the Netherlands, December 5 is Sinterklaas evening. Children often put a shoe by the fireplace or door, sometimes with a carrot or some hay for the saint's horse. Families may also swap gifts and funny rhymes, and in the morning children hope to find small treats.",
      tryThis: "Put a shoe by the door tonight and leave a kind note for someone to find."
    },
    {
      day: 6,
      cardImage: "assets/images/cards/day-06.jpg",
      title: "Saint Nicholas Day",
      emoji: "🎅",
      place: "Belgium",
      story: "St Nicholas was a bishop who lived long ago in Myra, in what is now Türkiye. He is remembered for kindness to people in need. On December 6, children in Belgium, Germany, and nearby countries often find sweets, nuts, or small gifts in shoes or boots left out the night before.",
      tryThis: "Do one secret kind deed today, such as tidying something for someone without being asked."
    },
    {
      day: 7,
      cardImage: "assets/images/cards/day-07.jpg",
      title: "The Night of Little Candles",
      emoji: "🏮",
      place: "Colombia",
      story: "On the evening of December 7, Colombian families celebrate Día de las Velitas, the Day of the Little Candles. People place candles and paper lanterns in windows, on balconies, and along streets. For many, it marks the beginning of the Christmas season, and neighbours often gather to enjoy the glow together.",
      tryThis: "With a grown-up, light a candle or switch on a lantern at dusk and enjoy the glow."
    },
    {
      day: 8,
      cardImage: "assets/images/cards/day-08.jpg",
      title: "The Yule Log",
      emoji: "🔥",
      place: "France and Britain",
      story: "Yule is an old midwinter festival of northern Europe. Traditionally, families chose a large log and burned it in the hearth through the longest nights, often saving a piece for luck. In France, people now enjoy a bûche de Noël, a cake shaped like a log.",
      tryThis: "Decorate a plain cake or a roll of bread to look like a little log."
    },
    {
      day: 9,
      cardImage: "assets/images/cards/day-09.jpg",
      title: "Strawberry Christmas Cake",
      emoji: "🍰",
      place: "Japan",
      story: "In Japan, Christmas is not a public holiday, but many families still mark it with a special treat. The classic Christmas cake is a light sponge with whipped cream and bright red strawberries. Its red and white colours look cheerful, and families often share it around December 24 or 25.",
      tryThis: "Share a bowl of strawberries or another red and white treat with your family today."
    },
    {
      day: 10,
      cardImage: "assets/images/cards/day-10.jpg",
      title: "La Befana and Her Broom",
      emoji: "🧹",
      place: "Italy",
      story: "In Italy, the story goes that a kind old woman called La Befana flies on a broomstick, bringing sweets to children on the night of January 5 into 6. Legend says she once missed the chance to follow the Wise Men. Now she visits every house, filling stockings with treats.",
      tryThis: "Draw La Befana on her broomstick and imagine where she might fly tonight."
    },
    {
      day: 11,
      cardImage: "assets/images/cards/day-11.jpg",
      title: "A Warm Christmas Sauna",
      emoji: "🧖",
      place: "Finland",
      story: "In Finland, the sauna is a much-loved part of everyday life. Traditionally, many families take a sauna on Christmas Eve afternoon to get clean, warm, and calm before the celebration begins. Afterwards, they may enjoy a quiet meal together, and some visit the graves of loved ones with candles.",
      tryThis: "Take a long warm bath or shower tonight and enjoy the quiet, cosy feeling."
    },
    {
      day: 12,
      cardImage: "assets/images/cards/day-12.jpg",
      title: "Yule Lads and Christmas Books",
      emoji: "🧦",
      place: "Iceland",
      story: "In Iceland, thirteen mischievous Yule Lads are said to visit in the nights before Christmas, starting on December 12. Children leave a shoe on the windowsill and hope for a small treat. On Christmas Eve, many families also swap books and read together, a custom called Jólabókaflóð.",
      tryThis: "Pick a book you love and read a chapter aloud to someone tonight."
    },
    {
      day: 13,
      cardImage: "assets/images/cards/day-13.jpg",
      title: "Saint Lucia's Crown of Light",
      emoji: "👑",
      place: "Sweden",
      story: "On December 13, Swedes celebrate St Lucia Day, a festival of light in the darkest part of the year. A child often leads a procession in a white gown and a crown of candles, today often battery lights. Everyone sings and shares lussekatter, golden saffron buns.",
      tryThis: "Make a paper crown with a yellow candle design, then wear it for a family song."
    },
    {
      day: 14,
      cardImage: "assets/images/cards/day-14.jpg",
      title: "Genna and the Ganna Game",
      emoji: "🏑",
      place: "Ethiopia",
      story: "In Ethiopia, Christmas is called Genna and is celebrated on January 7, following an older calendar used by the Ethiopian Orthodox Church. Many people dress in white and attend church services before dawn. Traditionally, boys and men play a hockey-like game, also called ganna, to mark the day.",
      tryThis: "Invent a simple game with a soft ball and a stick, and play it outside."
    },
    {
      day: 15,
      cardImage: "assets/images/cards/day-15.jpg",
      title: "Christmas in the Summer Sun",
      emoji: "🌞",
      place: "Australia",
      story: "December is the start of summer in Australia, so Christmas often looks very different from snowy cards. Many families head for the beach, enjoy a barbecue, or share a cold seafood lunch outdoors. Some even hang tinsel on surfboards, and Santa may swap his winter coat for shorts.",
      tryThis: "Imagine Christmas in summer and draw yourself celebrating in sunglasses or a swimsuit."
    },
    {
      day: 16,
      cardImage: "assets/images/cards/day-16.jpg",
      title: "Nine Nights of Las Posadas",
      emoji: "🏠",
      place: "Mexico",
      story: "Las Posadas begin on December 16 and last nine nights, ending on Christmas Eve. Neighbours walk together, singing, and act out Mary and Joseph searching for a place to stay. Each night ends at a home with a party, where children often break a piñata filled with sweets.",
      tryThis: "Sing a favourite song as you walk around the block or through your home."
    },
    {
      day: 17,
      cardImage: "assets/images/cards/day-17.jpg",
      title: "Parol Star Lanterns",
      emoji: "⭐",
      place: "Philippines",
      story: "In the Philippines, bright star-shaped lanterns called parols hang in windows and streets during the Christmas season. They were traditionally made of bamboo and paper, and many now glow with colourful lights. A parol often stands for the star in the Christmas story, shining to guide people home.",
      tryThis: "Cut a star from card or paper, decorate it, and hang it in a window."
    },
    {
      day: 18,
      cardImage: "assets/images/cards/day-18.jpg",
      title: "Skating to Early Church",
      emoji: "⛪",
      place: "Venezuela",
      story: "In Caracas, Venezuela, many people roller-skate to early-morning church services in the days before Christmas. Some roads are closed to cars so skaters can glide safely through the city streets. It is a lively, joyful way for neighbours and families to travel together as the festive season builds.",
      tryThis: "Go for a family walk, bike ride, or skate in a safe place today."
    },
    {
      day: 19,
      cardImage: "assets/images/cards/day-19.jpg",
      title: "The Spider Web Tree",
      emoji: "✨",
      place: "Ukraine",
      story: "In Ukraine, tree decorations shaped like spiders and webs are a much-loved custom. Legend says a poor family woke on Christmas morning to find spiders had covered their tree with webs that shone like silver in the sunrise. Many people believe such ornaments bring good luck.",
      tryThis: "Make a tiny web from string or silver paper and hang it on a tree."
    },
    {
      day: 20,
      cardImage: "assets/images/cards/day-20.jpg",
      title: "Stars and Mango Trees",
      emoji: "🌴",
      place: "India",
      story: "Christians in many parts of India, including Goa and Kerala, welcome Christmas with colourful star lanterns, lights, and nativity scenes. In some places, families also decorate mango or banana trees when a pine tree is hard to find. Many celebrate with special sweets and midnight church services.",
      tryThis: "Decorate a plant, branch, or tree outside with paper stars, leaves, or ribbons from home."
    },
    {
      day: 21,
      cardImage: "assets/images/cards/day-21.jpg",
      title: "The Longest Night",
      emoji: "🌅",
      place: "Around the world",
      story: "Around December 21, the winter solstice brings the shortest day of the year in the Northern Hemisphere, and many cultures have long marked it with fires, candles, and feasts. Meanwhile, in the Southern Hemisphere, this same day is the longest day of summer.",
      tryThis: "Watch the sunset today and notice what time it is, then share what you saw."
    },
    {
      day: 22,
      cardImage: "assets/images/cards/day-22.jpg",
      title: "The First Star Supper",
      emoji: "🥟",
      place: "Poland",
      story: "In Poland, the Christmas Eve supper, called Wigilia, traditionally begins when the first star appears in the evening sky. Families often set an extra place at the table for an unexpected guest. Many serve meat-free dishes, such as pierogi, and share a thin wafer, wishing each other well.",
      tryThis: "Look for the first star tonight and make a wish for someone else."
    },
    {
      day: 23,
      cardImage: "assets/images/cards/day-23.jpg",
      title: "Night of the Radishes",
      emoji: "🥕",
      place: "Mexico",
      story: "Every December 23, the city of Oaxaca holds the Noche de Rábanos, or Night of the Radishes. Artists carve giant radishes into figures, animals, and scenes from the Christmas story. Crowds line up to admire the displays, which are made only for that one evening before they wilt.",
      tryThis: "Carve a little animal from a radish, potato, or carrot with a grown-up."
    },
    {
      day: 24,
      cardImage: "assets/images/cards/day-24.jpg",
      title: "Christmas Eve Around the World",
      emoji: "🎁",
      place: "Around the world",
      story: "In many countries, including Germany, Poland, Sweden, Finland, and Mexico, the main Christmas celebration happens on the evening of December 24. Families often share a special meal, sing, attend a service, and open gifts. It is a night for gathering, and for thinking of people who are far away.",
      tryThis: "Call or write to someone far away and tell them one thing you appreciate."
    },
    {
      day: 25,
      cardImage: "assets/images/cards/day-25.jpg",
      title: "Merry Christmas!",
      emoji: "🔔",
      place: "Around the world",
      story: "Merry Christmas! Whether you celebrate with a feast, a quiet candle, or a long walk with family and friends, we hope this day brings you warmth and joy. May your home be filled with kindness, laughter, peace, and the happy feeling of being together.",
      tryThis: "Give someone a warm hug or a handwritten Merry Christmas message and share the cheer."
    }
  ]
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = ADVENT_DAYS_DATA;
} else {
  window.ADVENT_DAYS_DATA = ADVENT_DAYS_DATA;
}
