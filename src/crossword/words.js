// Words and their clues for the crossword. Everyday words with short, simple
// clues, so players of any level can enjoy it. One entry per line: WORD:clue
const LIST = `
DOG:A pet that barks
CAT:A pet that says meow
COW:Farm animal that gives milk
PIG:Pink farm animal that says oink
HEN:A female chicken
EGG:A hen lays this
FOX:Clever orange wild animal
OWL:Bird that is awake at night
BEE:Insect that makes honey
ANT:Tiny insect that lives in a colony
BAT:Flying animal that sleeps upside down
RAT:Animal like a big mouse
YAK:Hairy ox of the mountains
EEL:Long fish shaped like a snake
APE:Big monkey without a tail
HORSE:Animal you can ride
SHEEP:Farm animal that gives wool
GOAT:Farm animal with a beard
MOUSE:Small animal that likes cheese
TIGER:Big striped wild cat
LION:King of the jungle
BEAR:Big furry animal that sleeps all winter
WOLF:Wild animal that howls at the moon
DEER:Forest animal with antlers
ZEBRA:Horse-like animal with black and white stripes
CAMEL:Desert animal with a hump
SNAKE:Long animal with no legs
FROG:Green jumper that says ribbit
DUCK:Water bird that says quack
SHARK:Big fish with sharp teeth
WHALE:The biggest animal in the sea
CRAB:Sea animal that walks sideways
PANDA:Black and white bear that eats bamboo
MONKEY:Animal that loves bananas
RABBIT:Animal with long ears that hops
PARROT:Colorful bird that can talk
EAGLE:Big bird with sharp eyes
APPLE:Red or green fruit
MANGO:Sweet yellow tropical fruit
GRAPE:Small fruit that grows in bunches
LEMON:Sour yellow fruit
MELON:Big round fruit, juicy inside
PEACH:Soft fruit with fuzzy skin
PEAR:Fruit shaped like a bell
PLUM:Small purple fruit
BANANA:Long yellow fruit
ORANGE:Round fruit and a color
CHERRY:Small red fruit with a stone
BREAD:You make toast from it
RICE:Small white grains you cook
MILK:White drink from a cow
CAKE:Sweet food for a birthday
SOUP:Hot food you eat with a spoon
TEA:Hot drink made from leaves
HONEY:Sweet food made by bees
SALT:It makes food salty
SUGAR:It makes food sweet
PIZZA:Round food with cheese on top
PASTA:Italian food like spaghetti
CHEESE:Food made from milk, mice love it
BUTTER:Yellow spread for bread
CORN:Yellow grains on a cob
BEAN:A seed you can cook and eat
NUT:Hard seed in a shell
PIE:Baked dish with a crust
JAM:Sweet fruit spread
TOAST:Bread made brown and crispy
SALAD:Dish of fresh leaves
ONION:Vegetable that makes you cry
CARROT:Orange vegetable rabbits love
POTATO:Vegetable used for chips
TOMATO:Red fruit used in ketchup
SUN:It shines in the day sky
MOON:It shines in the night sky
STAR:It twinkles at night
SKY:It is blue on a clear day
RAIN:Water falling from clouds
SNOW:White and cold, falls in winter
WIND:Moving air
CLOUD:White and fluffy in the sky
STORM:Bad weather with thunder
RAINBOW:Colors in the sky after rain
SEA:Big body of salt water
RIVER:Water that flows to the sea
LAKE:Water with land all around it
HILL:Small mountain
ROCK:Hard piece of stone
SAND:You find it on a beach
TREE:Tall plant with a trunk
LEAF:Green part of a tree
ROSE:Flower with thorns
GRASS:Green plants on a lawn
FOREST:Place with many trees
ISLAND:Land with water all around
DESERT:Hot dry place with sand
OCEAN:Very big sea
WAVE:Water moving up and down in the sea
FIRE:It is hot and burns
ICE:Frozen water
STONE:Small rock
EARTH:Our planet
WATER:Clear drink, H2O
SPRING:Season when flowers bloom
SUMMER:The hottest season
WINTER:The coldest season
AUTUMN:Season when leaves fall
HEAD:Top part of your body
HAND:It has five fingers
FOOT:You stand on it
EYE:You see with it
EAR:You hear with it
NOSE:You smell with it
MOUTH:You eat with it
ARM:Your hand is at the end of it
LEG:You walk on it
TOE:Finger on your foot
KNEE:Middle of your leg, it bends
HAIR:It grows on your head
TOOTH:You bite with it
HEART:It beats in your chest
BACK:Opposite of front
NECK:It joins head and body
RED:Color of a tomato
BLUE:Color of the sky
GREEN:Color of grass
PINK:Light red color
BLACK:Color of the night
WHITE:Color of snow
BROWN:Color of chocolate
GOLD:Shiny yellow metal
SILVER:Shiny grey metal
BALL:Round toy you kick or throw
KITE:Toy that flies on a string
DOLL:Toy that looks like a person
GAME:Something you play to have fun
DRUM:Instrument you hit
BELL:It rings, ding dong
BOOK:You read it
PEN:You write with ink with it
PENCIL:You write with it and can erase
DESK:Table at school
CHAIR:You sit on it
TABLE:You eat at it
BED:You sleep in it
DOOR:You open it to go in
WINDOW:Glass in a wall to look out
WALL:Side of a room
ROOF:Top of a house
HOUSE:A home to live in
ROOM:Part of a house
KEY:It opens a lock
LAMP:It gives light
CLOCK:It tells the time
PHONE:You call people with it
CUP:You drink from it
PLATE:You put food on it
SPOON:You eat soup with it
FORK:You eat with it, it has points
KNIFE:You cut with it
BOX:Container with sides
BAG:You carry things in it
HAT:You wear it on your head
SHOE:You wear it on your foot
SOCK:You wear it under a shoe
COAT:Warm jacket for winter
SHIRT:Top with buttons
DRESS:Clothing for a girl or woman
RING:Jewel you wear on a finger
CAR:It has four wheels and drives on roads
BUS:Big vehicle for many people
TRAIN:It runs on rails
PLANE:It flies people in the sky
BOAT:It floats on water
SHIP:Big boat
BIKE:It has two wheels and pedals
ROAD:Cars drive on it
MAP:It shows where places are
CITY:Big town
TOWN:Small city
PARK:Green place to play in a city
SHOP:You buy things here
SCHOOL:You learn here
FARM:Place with animals and crops
ZOO:Place to see wild animals
BRIDGE:It goes over a river
TOWER:Very tall building
CASTLE:Home of a king
KING:A man who rules a land
QUEEN:A woman who rules a land
FRIEND:Someone you like and trust
BABY:Very young child
MOTHER:Your mom
FATHER:Your dad
SISTER:A girl in your family
BROTHER:A boy in your family
DOCTOR:Person who helps sick people
TEACHER:Person who teaches at school
FARMER:Person who works on a farm
PILOT:Person who flies a plane
CHEF:Person who cooks in a restaurant
ONE:Number after zero
TWO:Number after one
THREE:Number after two
FOUR:Number of legs on a dog
FIVE:Number of fingers on a hand
SIX:Number after five
SEVEN:Days in a week
EIGHT:Legs on a spider
NINE:Number before ten
TEN:Number of toes
DAY:When the sun is up
NIGHT:When it is dark
WEEK:Seven days
YEAR:Twelve months
HOUR:Sixty minutes
MORNING:Early part of the day
HAPPY:Feeling glad
SAD:Feeling unhappy
BIG:Not small
SMALL:Not big
HOT:Not cold
COLD:Not hot
FAST:Very quick
SLOW:Not fast
NEW:Not old
OLD:Not new
TALL:Very high, like a giraffe
SOFT:Not hard, like a pillow
LOUD:Very noisy
OPEN:Not closed
FULL:Nothing more can go in
EMPTY:Nothing inside
RUN:Move very fast on foot
WALK:Move on foot
JUMP:Go up into the air
SWIM:Move in water
SING:Make music with your voice
DANCE:Move to music
READ:Look at words in a book
WRITE:Put words on paper
COOK:Make food
SLEEP:Rest at night with eyes closed
EAT:Put food in your mouth
DRINK:Take water in your mouth
PLAY:Have fun with a game
SMILE:Happy face
LAUGH:Ha ha ha
MUSIC:Songs and sounds you enjoy
SONG:Music with words
PARTY:Fun event with friends
GIFT:A present
LOVE:Strong warm feeling
DREAM:Story you see while asleep
`;

export const WORDS = LIST.trim()
  .split('\n')
  .map(line => {
    const k = line.indexOf(':');
    return { word: line.slice(0, k), clue: line.slice(k + 1) };
  });
