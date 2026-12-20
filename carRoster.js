// Model, tier, price in thousands, platform, aero, front/rear lights,
// wheel spokes, km/h, acceleration, handling, stability, nitrous, engine pitch.
const catalog={
  KAZE:[
    ['S15-R',1,12,'coupe','lip','blade','split',6,216,48,57,76,50,1.08],
    ['180 Drift',1,14,'fastback','duck','pop','bar',5,209,46,54,82,52,1.12],
    ['Z33 Edge',1,24,'fastback','lip','slit','triangle',7,235,54,59,72,55,.98],
    ['R32 Kai',2,42,'coupe','GT','slit','rings',6,259,62,69,74,65,1.03],
    ['Z40 Nami',2,64,'fastback','duck','blade','split',9,274,66,67,80,63,1.02],
    ['R34 V',2,92,'coupe','GT','blade','rings',5,292,71,74,78,72,1.04],
    ['R35 Zero',3,188,'wide','swan','blade','rings',10,319,81,80,74,77,.96]
  ],
  AKUMA:[
    ['S2 Road',1,15,'roadster','lip','slit','split',7,221,49,62,73,49,1.27],
    ['FD Spirit',2,56,'fastback','popGT','pop','rings',5,267,61,72,85,66,1.41],
    ['IX Rally',2,47,'sedan','GT','blade','triangle',8,257,63,75,63,58,1.14],
    ['ST-X',2,52,'sedan','swan','slit','split',10,262,65,76,68,61,.89],
    ['A80 Rei',2,78,'wide','GT','rings','rings',6,285,70,68,84,74,1.05],
    ['A90 Oni',2,106,'fastback','duck','Y','split',8,297,72,73,87,70,1.09],
    ['NX-R',3,210,'mid','active','blade','bar',9,324,83,85,77,76,1.21]
  ],
  VALKOR:[
    ['K4 Crest',2,96,'rear','GT','rings','split',8,289,68,79,70,62,1.18],
    ['RS-3 Weiss',3,242,'rear','swan','rings','bar',9,317,81,92,74,78,1.24],
    ['Turbo Nord',3,268,'rear','active','rings','split',10,335,86,86,80,82,1.15],
    ['GT Norden',3,375,'mid','active','slit','triangle',5,341,84,88,83,84,1.31],
    ['918 Blitz',4,675,'spyder','active','blade','split',10,378,93,94,86,88,1.19],
    ['Renn X',4,830,'prototype','swan','Y','bar',7,399,95,97,91,94,1.26]
  ],
  VELOCE:[
    ['Corsa 80',2,112,'wedge','GT','pop','split',5,295,72,70,79,71,1.13],
    ['F40 Rosso',3,290,'wedge','GT','pop','rings',6,326,79,81,86,87,1.22],
    ['Tempesta',3,237,'mid','duck','Y','split',9,329,83,84,78,80,1.32],
    ['Pista 48',3,312,'mid','lip','blade','rings',5,345,86,87,82,81,1.28],
    ['Aventis',3,398,'wedge','swan','Y','triangle',7,354,88,86,84,84,1.25],
    ['Luce V12',4,790,'spyder','active','slit','rings',5,389,95,93,87,92,1.33],
    ['Veleno',4,955,'prototype','swan','Y','triangle',10,412,96,96,92,95,1.3]
  ],
  EISEN:[
    ['E36 Club',1,18,'coupe','lip','rings','split',8,229,52,60,79,53,1.06],
    ['M3 Nacht',2,87,'coupe','GT','rings','split',10,287,69,76,83,68,1.16],
    ['M4 Licht',2,109,'wide','duck','rings','blade',7,293,74,71,82,76,1.01],
    ['RS Avant',2,125,'wagon','lip','blade','bar',10,301,76,72,69,70,.86],
    ['R10 Quarz',3,225,'mid','GT','blade','split',8,332,82,83,81,79,1.23],
    ['Schwarz GT',3,335,'long','swan','slit','bar',9,348,85,89,86,85,.83]
  ],
  IRONCLAD:[
    ['Hemi 70',1,22,'muscle','duck','rings','bar',5,241,58,49,81,61,.72],
    ['Hellion',2,84,'muscle','lip','rings','split',7,290,74,60,87,82,.76],
    ['Stallion D',3,215,'long','swan','blade','triangle',10,323,81,79,88,79,.82],
    ['Z06 Razor',3,252,'mid','GT','slit','triangle',5,336,86,83,84,85,.94],
    ['Venom R',3,305,'long','GT','blade','split',6,343,84,86,89,87,.8],
    ['GT Apex',4,650,'prototype','active','slit','rings',8,382,92,93,93,90,1.07]
  ],
  ALBION:[
    ['Elan S',2,89,'roadster','duck','blade','rings',9,284,66,81,76,69,1.17],
    ['Vantage V',3,192,'long','lip','slit','bar',10,312,79,80,85,79,.91],
    ['720 Aero',3,357,'mid','active','Y','blade',7,349,87,88,84,87,1.2],
    ['P-One',4,705,'prototype','active','blade','bar',6,391,94,96,90,92,1.11],
    ['S-R Track',4,844,'spyder','swan','Y','blade',9,395,94,98,92,94,1.29],
    ['Valkyr',4,1050,'prototype','GT','slit','split',10,421,97,99,95,97,1.35]
  ],
  KRONOS:[
    ['AR-S',4,725,'canopy','GT','blade','split',5,398,94,91,88,98,1.06],
    ['Regent',4,810,'canopy','active','slit','bar',7,410,95,92,94,94,.92],
    ['Huayra V',4,875,'spyder','duck','rings','rings',9,403,93,95,96,93,1.14],
    ['C16 Zenith',4,980,'wide','active','blade','bar',10,427,98,94,91,96,.79],
    ['JSK-R Apex',4,1200,'canopy','swan','blade','blade',8,438,100,100,98,100,1.09],
    ['JSK-C','X',null,'canopy','boomerang','razor','blade',10,477,109,109,105,109,1.16]
  ]
};
export const brands=Object.keys(catalog);
export const cars=brands.flatMap((brand,b)=>catalog[brand].map((
  [model,tier,price,platform,aero,front,rear,spokes,speed,accel,grip,drift,nitro,pitch],i
)=>({
  id:brand+' '+model,brand,model,tier,price:price===null?null:price*1000,platform,aero,front,rear,spokes,
  speed,accel,grip,drift,nitro,pitch,brake:grip*.42,
  scoop:['sedan','prototype','canopy'].includes(platform)||aero==='popGT',
  color:['#198aff','#e22b41','#bfcde0','#ff8225','#7652e4','#ffb526','#14a887','#39cee8'][(b+i)%8]
})));
export const starter=cars[0],edition=cars.at(-1);
export const findCar=id=>cars.find(c=>c.id===id);
export const credits=n=>n.toLocaleString('en-US')+' CR';
