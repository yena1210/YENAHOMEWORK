# 출처와 라이선스

| 파일 | 출처 | 라이선스 | 비고 |
|---|---|---|---|
| tex_paper_cold.webp | ambientCG Paper001 (https://ambientcg.com/view?id=Paper001) | CC0 | Color 맵 흑백, 대비 정리. 수채 종이 결 |
| tex_paper_fiber.webp | ambientCG Paper002 (https://ambientcg.com/view?id=Paper002) | CC0 | Color 맵 흑백. 섬유 종이 |
| tex_crumple.webp | ambientCG Paper003 (https://ambientcg.com/view?id=Paper003) | CC0 | Displacement 맵. 큰 주름 |
| tex_linen.webp | ambientCG Fabric039 (https://ambientcg.com/view?id=Fabric039) | CC0 | Color 맵 흑백. 리넨 짜임 |
| parts/Foliage*, LeafSet*, PineNeedles001_* | ambientCG Foliage001·003·006·008, LeafSet005·012·017·019·020·026·029, PineNeedles001 (https://ambientcg.com) | CC0 | 실물 잎·풀 사진의 Opacity 맵을 부품으로 자름 |
| parts/photo_oak.png | Wikimedia Commons "Bare Oak Tree.jpg" (https://commons.wikimedia.org/wiki/File:Bare_Oak_Tree.jpg) | Public domain | 사진에서 실루엣 추출 |
| parts/photo_branches.png | Wikimedia Commons "Orange sunset clouds behind winter tree branches.jpg" | Public domain | 사진에서 실루엣 추출 (현재 장면에서는 안 씀) |
| parts/photo_treeline.png | Wikimedia Commons "Tree silhouettes against orange sky (Unsplash).jpg" | CC0 | 사진에서 원경 숲 띠 추출 |
| parts/photo_moon.png | Wikimedia Commons "Crescent moon 2025.jpg" | CC0 | 밝은 초승달만 추출 |
| parts/bird_*.png | Wikimedia Commons "Bird silhouettes 2008-07-14 13-00.jpg" | Public domain | 날아가는 새를 하나씩 추출 |
| parts/photo_castle*.png | Wikimedia Commons "Castel Sant'Angelo at dusk, Rome, Italy.jpg" | CC0 | 하늘과 색으로 구분해 실루엣과 창문 불빛 추출 (성 있는 안에만 사용) |
| scenes/forest_* | 위 부품을 scripts/compose_forest.py로 배치 | — | 임시(_temp 성격). 형태는 모두 사진 재료 |

## 라이브러리 (lib/)
| 파일 | 버전 | 출처 | 라이선스 |
|---|---|---|---|
| p5.min.js | 2.3.3 | https://p5js.org | LGPL-2.1 |
| ml5.min.js | 1.4.0 | https://unpkg.com/ml5@1.4.0 | MIT |
| lil-gui.esm.min.js | 0.21.0 | https://unpkg.com/lil-gui@0.21.0 | MIT |

## 레퍼런스 (references/)
작업 참고용이며 앱에 포함하지 않는다. 배포할 때 references/는 빼는 것을 검토한다.

## 글꼴 (assets/fonts/)
| 파일 | 출처 | 라이선스 |
|---|---|---|
| IMFeEN*.ttf | Google Fonts IM Fell English (github.com/google/fonts/ofl/imfellenglish) | OFL |
| NotoSerifKR-*.woff2 (본명조) | Noto CJK (github.com/notofonts/noto-cjk, Serif/SubsetOTF/KR) — 한글 완성형·영문·문장부호만 남겨 woff2로 줄임 | SIL OFL 1.1 (assets/fonts/OFL-NotoSerifKR.txt) |

## 기타
| assets/raw/photos/hand_open.png | Wikimedia Commons "Left Hand of a Female Human.png" | CC0 | 가짜 웹캠 검사용만 (앱에 안 나옴) |
| scenes/title_* | 사진 부품을 scripts/compose_title.py로 배치 | — | 타이틀 종이 무대 |

## 동물·곤충 실루엣 (assets/raw/animals/, Openverse에서 찾은 CC0·퍼블릭 도메인 사진에서 배경 제거 모델로 윤곽만 땀)
| id | 원본 제목 | 작가 | 라이선스 | 출처 |
|---|---|---|---|---|
| rabbit | Rabbit | JFGryphon | cc0 | https://www.flickr.com/photos/30484128@N03/52661792224 |
| fox | Cascade Red Fox | shesnuckinfuts | None | https://www.flickr.com/photos/77931884@N00/51571695277 |
| cat | Domestic cat sitting sidewalk people |  | None | https://www.rawpixel.com/image/3282380/free-photo-image-cat-animal-kitten |
| dog | Animals Puppy | Torsten Dettlaff | None | https://stocksnap.io/photo/animals-puppy-OOH59BAHBL |
| squirrel | Golden-mantled Ground Squirrel | shesnuckinfuts | None | https://www.flickr.com/photos/77931884@N00/51658168462 |
| deer | Deer Nature | Ian Livesey | None | https://stocksnap.io/photo/deer-nature-3WV6PYSQTQ |
| horse | cart-horse standing meadow. Etching J |  | None | https://www.rawpixel.com/image/13980765/cart-horse-standing-meadow-etching-scott-after-davis |
| owl | Great horned owl along lower Columbia River | USFWS Pacific | None | https://www.flickr.com/photos/52133016@N08/51903468636 |
| sparrow | Sparrow Bird | World Wildlife | None | https://stocksnap.io/photo/sparrow-bird-GVQVZNAH5X |
| seagull | Free seagull flying sky image |  | None | https://www.rawpixel.com/image/5901525/photo-image-public-domain-nature-bird |
| goose | Goose | sandro349 | None | https://www.flickr.com/photos/186236561@N02/49596926258 |
| swan | Trumpeter swans at Seedskadee National Wildlife Refuge | USFWS Mountain Prairie | None | https://www.flickr.com/photos/51986662@N05/52250350141 |
| duck | A redhead duck resting along the ocean shoreline north of Ra | CapeHatterasNPS | None | https://www.flickr.com/photos/106602675@N05/52045341231 |
| butterfly | Monarch butterfly at Seedskadee National Wildlife Refuge | USFWS Mountain Prairie | pdm | https://www.flickr.com/photos/51986662@N05/51403549447 |
| dragonfly | Couple of Dragonflies 1 | ori.navott | None | https://www.flickr.com/photos/193729260@N05/51396899943 |
| bee | Honey Bee (Apis mellifera) on Crown Daisy (Glebionis coronar | Anna N Chapman | None | https://www.flickr.com/photos/188843838@N07/51782575215 |
| snail | Snail | brenkee | None | https://www.flickr.com/photos/55128416@N05/21116406284 |
| ladybug | Ladybug Ladybird | Aaron Burden | None | https://stocksnap.io/photo/ladybug-ladybird-90WPONXF61 |
| beetle | Cottonwood Stag Beetle, Lucanus mazama, male. 57855. Det. R. | Ranger Robb | None | https://www.flickr.com/photos/39422575@N02/51965162008 |
| crab | v14 588 Uka Crab | thecmn | None | https://www.flickr.com/photos/97947597@N00/51573194587 |
| fish | Largemouth Bass (Micropterus salmoides) | USFWS Mountain Prairie | None | https://www.flickr.com/photos/51986662@N05/51745624867 |
| dolphin |  |  | None | https://www.rawpixel.com/image/6064418/free-public-domain-cc0-photo |
| turtle | Eastern Box Turtle at NS | LandBetweentheLakesKYTN | None | https://www.flickr.com/photos/82242140@N05/27228873983 |
| hedgehog | Hedgehog background |  | None | https://www.rawpixel.com/image/6034115/photo-image-background-public-domain-cute |
| frog | Green golden bell frog sits |  | cc0 | https://www.rawpixel.com/image/3340520/free-photo-image-amphibian-animal-cc0 |
| elephant | White Elephant Sculpture | Thad Zajdowicz | None | https://www.flickr.com/photos/40632439@N00/51945662827 |
| giraffe | Masai giraffe | Thad Zajdowicz | None | https://www.flickr.com/photos/40632439@N00/51832884568 |
| deer (교체/추가) | White-tailed deer (Odocoileus virginianus) | GlacierNPS | pdm | https://www.flickr.com/photos/43288043@N04/51326841831 |
| dog (교체/추가) | Small standing dog teeth bared; |  | cc0 | https://www.rawpixel.com/image/7484439/photo-image-dog-eyes-public-domain |
| eagle (교체/추가) | Free eagle flying blue sky |  | cc0 | https://www.rawpixel.com/image/5905359/photo-image-public-domain-nature-free |
| frog (교체/추가) | Free green frog image |  | cc0 | https://www.rawpixel.com/image/5920394/photo-image-background-public-domain-green |
| swan (교체/추가) | White swan swimming alone |  | cc0 | https://www.rawpixel.com/image/6031142/photo-image-public-domain-nature-bird |
| wolf (교체/추가) | Free cute wolf howling image |  | cc0 | https://www.rawpixel.com/image/5905373/photo-image-background-public-domain-dog |
| frog (다시 교체) | Free green frog image |  | cc0 | https://www.rawpixel.com/image/5901788/photo-image-background-public-domain-green |
| deer (다리 보이는 사진으로 교체) | Bull elk in Mammoth Hot Springs (3) | YellowstoneNPS | pdm | https://www.flickr.com/photos/80223459@N05/52559766619 |
| rabbit (진짜 토끼 사진으로 교체, 실루엣·동화 그림 공용) | Free wild rabbit image |  | cc0 | https://www.rawpixel.com/image/5917359/image-background-public-domain-nature |

## 동화(C) 재료 사진
| 파일 | 제목 | 작가 | 라이선스 | 출처 |
|---|---|---|---|---|
| story/rose_10 | Wild Rose | Bob Richards | cc0 | https://stocksnap.io/photo/wild-rose-B4WPCHZZYR |
| story/rose_16 |  |  | cc0 | https://www.rawpixel.com/image/6045501/free-public-domain-cc0-photo |
| story/bluetit_02 | Parus Caeruleus Blue Tit bird |  | cc0 | https://www.rawpixel.com/image/8812227/parus-caeruleus-blue-tit-bird |
| story/bluebell_06 | Bluebells Hyacinthoides | JOHN K THORNE | cc0 | https://www.flickr.com/photos/89918055@N05/52004489754 |
| story/meadow_13 | Tree Green | Skitter Photo | cc0 | https://stocksnap.io/photo/tree-green-K91LZQUBJI |
| story/meadow_03 | Mountain Meadow | Matt Bango | cc0 | https://stocksnap.io/photo/mountain-meadow-NTCOR9SXVK |
| story/Foliage001 (잎 컬러+알파) | Foliage001 | ambientCG | CC0 | https://ambientcg.com/view?id=Foliage001 |
| story/Foliage006 (잎 컬러+알파) | Foliage006 | ambientCG | CC0 | https://ambientcg.com/view?id=Foliage006 |
| story/LeafSet017 (잎 컬러+알파) | LeafSet017 | ambientCG | CC0 | https://ambientcg.com/view?id=LeafSet017 |
| story/props/pine_10 | fir-tree w ribbons at church Holy Trinity Dudesti 9 Mar 2023 | M. Cristian-Ioan | pdm | https://www.flickr.com/photos/198268261@N07/54180372041 |
| story/props/mushroom_01 | Fly Agaric. | Bernard Spragg | pdm | https://www.flickr.com/photos/88123769@N02/52063358558 |
| story/props/mushroom_04 | Fly Agaric. | Bernard Spragg | pdm | https://www.flickr.com/photos/88123769@N02/51933371600 |
| story/props/mushroom_05 | Amanita muscaria, | Bernard Spragg | pdm | https://www.flickr.com/photos/88123769@N02/52173196295 |
| story/props/mushroom_07 | Fly agaric. | Bernard Spragg | pdm | https://www.flickr.com/photos/88123769@N02/53451523967 |
| story/props/fernf_01 | Cinnamon fern frond | jeremyosborn | pdm | https://www.flickr.com/photos/78334038@N00/52982888787 |
| story/props/fernf_10 | Leaves green fern plant |  | cc0 | https://www.rawpixel.com/image/3295457/free-photo-image-cc0-creative-commons |
| story/props/oak_00 | Acorn | Wayne National Forest | pdm | https://www.flickr.com/photos/39244790@N04/52494782534 |
| story/props/oak_03 | Single Tree | Matt Bango | cc0 | https://stocksnap.io/photo/single-tree-GFZE0CFAKF |
| story/props/lily_05 | Water lily | joka2000 | cc0 | https://www.flickr.com/photos/77585122@N00/55425067616 |
| story/props/lily_07 | Water Lily | The amazing / amazed elderly | pdm | https://www.flickr.com/photos/199243360@N02/54736700321 |
| story/props/lily_10 | Lily Pad | Bob Richards | cc0 | https://stocksnap.io/photo/lily-pad-A6ZEIQ32GJ |
| story/props/reed_11 | Grote lisdodde - Broadleaf cattail | Luc Coekaerts from Tessenderlo | cc0 | https://www.flickr.com/photos/92947007@N03/51704968724 |
| story/props/reed_12 | Grote lisdodde - Broadleaf cattail | Luc Coekaerts from Tessenderlo | cc0 | https://www.flickr.com/photos/92947007@N03/51704968264 |
| story/props/reed_13 | Grote lisdodde - Broadleaf cattail | Luc Coekaerts from Tessenderlo | cc0 | https://www.flickr.com/photos/92947007@N03/51704573543 |
| story/props/reed_15 | Grote lisdodde - Broadleaf cattail | Luc Coekaerts from Tessenderlo | cc0 | https://www.flickr.com/photos/92947007@N03/51703494062 |
| story/props/rock_08 | Moeraki Boulders Beach. Otago. | Bernard Spragg | pdm | https://www.flickr.com/photos/88123769@N02/52116071709 |
| story/props/rock_10 | Boulders | Joshua Tree National Park | pdm | https://www.flickr.com/photos/115357548@N08/51343994643 |
| story/props/shell_05 | Small seashell | Lauri P. Photography | pdm | https://www.flickr.com/photos/196810465@N05/52841683963 |
| story/props/shell_09 | Scallop shell. you think term |  | cc0 | https://www.rawpixel.com/image/4024922/photo-image-beaches-food |
| story/props/shell_10 | Scallop shell sands. Scallop is |  | cc0 | https://www.rawpixel.com/image/4023519/photo-image-nature-beach |
| story/props/shell_13 | Cesapecten sp. | BC Geology | cc0 | https://www.flickr.com/photos/193633178@N04/51366198752 |
| story/props/dune_09 | Marram Grass | Gulo_canadensis | cc0 | https://www.flickr.com/photos/204563362@N05/55274426170 |
| story/props/daisy_09 | Oxeye daisy, Upton-by-Chester, Cheshire, UK, 2023. | Phlips photos | pdm | https://www.flickr.com/photos/113045382@N02/52946397642 |
| story/props/daisy_13 | 109 Leucanthemum Vulgare, AKA Oxeye Daisy Or Ox-eye Daisy (2 | The Fun Chronicles | cc0 | https://www.flickr.com/photos/196406308@N04/52424259006 |

## 2026-11-24 교체: 자세가 동작에 맞지 않던 동물 (네 발로 걷는 옆모습으로)
그림자 실루엣(assets/raw/animals/)과 동화 그림(assets/raw/story/animals/)에 같이 쓴다. 늑대는 그림자 = 예전 울부짖는 사진(위 표), 동화 그림 = 아래 사진. 강아지는 그림자 = 걷는 개 옆모습(Black dog walking grass, rawpixel, cc0, https://www.rawpixel.com/image/6038485/photo-image-public-domain-plant-black), 동화 그림 = 비글.
| id | 원본 제목 | 작가 | 라이선스 | 출처 |
|---|---|---|---|---|
| cat | tabby cat walking along ledge | (rawpixel) | cc0 | https://www.rawpixel.com/image/3296734/free-photo-image-cat-animal-bear |
| elephant | African elephant walking down hill (profile view) at Oakland Zoo | D Coetzee | cc0 | https://www.flickr.com/photos/29507259@N02/11549106314 |
| dog | Dog Beagle | (StockSnap) | cc0 | https://stocksnap.io/photo/dog-beagle-ZRBDBYVYIQ |
| wolf (동화 그림만) | Free arctic wolf standing log | (rawpixel) | cc0 | https://www.rawpixel.com/image/5924979/photo-image-background-public-domain-tree |
- 코끼리: 등 위 잡동사니를 지우고 12° 돌려 수평으로. 사슴벌레(beetle): 위에서 찍은 표본 사진을 동화 그림에서만 눕힘(머리가 앞으로).

## 소리 (assets/sounds/, 2026-11-25) — Openverse에서 찾은 Freesound CC0 녹음 (미리듣기 mp3)
| 파일 | 원본 제목 | 작가 | 라이선스 | 출처 |
|---|---|---|---|---|
| sounds/page.mp3 | Page Turn | davidbain | cc0 | https://freesound.org/people/davidbain/sounds/136778 |
| sounds/page2.mp3 | Page Turn 02.wav | MATRIXXX_ | cc0 | https://freesound.org/people/MATRIXXX_/sounds/397549 |
| sounds/bell.mp3 | Small Bell | steffcaffrey | cc0 | https://freesound.org/people/steffcaffrey/sounds/452371 |
| sounds/glimmer.mp3 | Glimmer.wav | opticaillusions | cc0 | https://freesound.org/people/opticaillusions/sounds/521873 |
| sounds/gleam.mp3 | GLEAM-GLOW-SFX-CHIME.wav | newagesoup | cc0 | https://freesound.org/people/newagesoup/sounds/351408 |
| sounds/name.mp3 | Chime Notification | Jofae | cc0 | https://freesound.org/people/Jofae/sounds/380482 |
| sounds/chime.mp3 | Wind Chime (G-003) +.wav | GnoteSoundz | cc0 | https://freesound.org/people/GnoteSoundz/sounds/169855 |
| sounds/tap.mp3 | wood_block.ogg | stwime | cc0 | https://freesound.org/people/stwime/sounds/555545 |
| sounds/thump.mp3 | Thump.mp3 | mpuffenbarger | cc0 | https://freesound.org/people/mpuffenbarger/sounds/683031 |
| sounds/amb_meadow.mp3 | GRASS IN THE WIND.wav | ciccarelli | cc0 | https://freesound.org/people/ciccarelli/sounds/135870 |
| sounds/amb_birds.mp3 | Birds-Morning Dove & Song Birds - St Augustine-April.wav | Bansemer | cc0 | https://freesound.org/people/Bansemer/sounds/117660 |
| sounds/amb_forest.mp3 | forest ambience constant breeze.flac | kyles | cc0 | https://freesound.org/people/kyles/sounds/637559 |
| sounds/amb_sea.mp3 | Gentle ocean waves birdsong and gull.WAV | jackmichaelking | cc0 | https://freesound.org/people/jackmichaelking/sounds/518637 |
| sounds/amb_pond.mp3 | pond frogs and birds.mp3 | rebelgirl2006_tiger | cc0 | https://freesound.org/people/rebelgirl2006_tiger/sounds/345601 |
| sounds/amb_night.mp3 | crickets night forest with 2 sharp close cicadas back and forth.flac | kyles | cc0 | https://freesound.org/people/kyles/sounds/453862 |
| sounds/lullaby.mp3 | Music Box Lullaby Clip | AudioBitsAndBytes | cc0 | https://freesound.org/people/AudioBitsAndBytes/sounds/163644 |

## 도감 (assets/processed/book/)
| 파일 | 출처 | 라이선스 | 비고 |
|---|---|---|---|
| nightsky.jpg | StockSnap "Nature Sky" (https://stocksnap.io/photo/nature-sky-FD9LND0303) | CC0 | 별자리 쪽 밤하늘 |
| band.png, corner.png | 동화 액자(worlds/frame.png)에서 잘라냄 | — | scripts/make_book_parts.py |

## 달나라 세계 (assets/raw/story/, 2026-11-26)
| 파일 | 원본 | 라이선스 | 출처 |
|---|---|---|---|
| props/moondisk | Moon Surface (StockSnap) | CC0 | https://stocksnap.io/photo/moon-surface-JQG2VEJN6M |
| props/earth | 'The Blue Marble' (NASA, rawpixel) | CC0 | https://www.rawpixel.com/image/8718223/photo-image-planet-public-domain-earth |
| lunar_ground.jpg | Earthrise (NASA Apollo, Flickr) | 퍼블릭 도메인 | https://www.flickr.com/photos/143220073@N04/52086700483 |
| lunar_craters.jpg | Moon Surface (StockSnap) | CC0 | https://stocksnap.io/photo/moon-surface-H7M0CTFOBD |
| props/cloud_a | Cumulus Clouds (StockSnap) | CC0 | https://stocksnap.io/photo/cumulus-clouds-RNUVHVEM6Q |
| props/cloud_b | Giants in the Sky - Cumulonimbus (Flickr) | 퍼블릭 도메인 | https://www.flickr.com/photos/49793991@N04/54372177148 |
| props/cloud_c | Strong weather ahead (Flickr) | CC0 | https://www.flickr.com/photos/15802578@N00/51692675348 |

## 2026-11-26 교체: 고슴도치 (네 발로 걷는 모습)
동화 그림만 교체(assets/raw/story/animals/hedgehog.jpg, 원본에서 고슴도치 부분만 잘라 씀). 그림자 실루엣은 예전 사진 그대로.
| id | 원본 제목 | 작가 | 라이선스 | 출처 |
|---|---|---|---|---|
| hedgehog (동화 그림) | western european hedgehog, west european hedgehog | Niklas Wahlberg | cc0 | https://www.inaturalist.org/photos/406548164 |
- 젖은 바닥에 비친 그림자·회색 바닥을 색으로 걸러 내고, 배 아래 털 조각을 다듬음.

## 2026-11-26 추가: 땅에서 걷는 동물 4종 (곰·펭귄·양·너구리)
그림자 실루엣(assets/raw/animals/)과 동화 그림(assets/raw/story/animals/)에 같이 씀. 원본에서 동물 부분만 잘라 씀. 모두 왼쪽을 봐서 오른쪽으로 뒤집음.
| id | 원본 제목 | 작가 | 라이선스 | 출처 |
|---|---|---|---|---|
| bear | 812 (skinny) 6-30-20 NPS Photo/T. Carmack | KatmaiNPS (미국 국립공원관리청) | pdm | https://www.flickr.com/photos/99350217@N03/50383378317 |
| penguin | U.S. Ambassador in Antarctica 2010 - Day 3 | US Embassy New Zealand | pdm | https://www.flickr.com/photos/46907600@N02/5245341604 |
| sheep | Silverdale Residents-2/3 | Ian Livesey | pdm | https://www.flickr.com/photos/29488979@N06/26118677317 |
| raccoon | Raccoon | YoungSue | pdm | https://www.flickr.com/photos/95782365@N08/48081876023 |
- 양: 털에 칠한 파란·분홍 표시를 색만 빼고 밝기를 주변 털에 맞춤(무늬는 그대로).

## 2026-11-26 추가: 모험 이야기 소품
| id | 원본 제목 | 작가 | 라이선스 | 출처 |
|---|---|---|---|---|
| story/props/chest (보물 상자) | Antique wooden chest with lock | Art Institute of Chicago | cc0 | https://www.rawpixel.com/image/8933202/chest |
| story/props/chest_open (열린 상자) | 위 상자 사진에서 뚜껑을 오려 세우고 속을 어둡게 (make_quest_props.chest_open) | 같은 출처 | cc0 | — |
- 먹구름(stormcloud_0·1)은 위 표의 cloud_c·cloud_b 사진, 연잎(lilypad)은 lily_07 사진의 잎 부분을 그림 처리.

## 2026-11-26 교체: 오리 (발이 보이는 걷는 모습)
동화 그림만 교체(그림자 실루엣은 예전 사진). 예전 사진은 얕은 물에 서 있어 발이 물에 잠겨 잘려 보였음. 왼쪽을 봐서 동화 그림에서 뒤집음.
| id | 원본 제목 | 작가 | 라이선스 | 출처 |
|---|---|---|---|---|
| duck (동화 그림) | Walking duck | StockyPics | cc0 | https://www.flickr.com/photos/135371437@N04/25192164159 |

## 2026-11-26 교체: 실루엣·동화 그림 (다리가 다 보이게, 서 있게)
- 오리·고슴도치·늑대 실루엣은 이제 동화 그림과 같은 사진(위 표의 청둥오리·걷는 고슴도치·북극늑대)에서 만듦. (누워 있던 고슴도치·앉아 울부짖던 늑대 실루엣은 안 씀)
- 꽃게: 예전 원본은 옛 판화(다른 작가의 그림)였음 → 사진으로 교체(다른 작가 그림은 쓰지 않는다는 원칙).
| id | 원본 제목 | 작가 | 라이선스 | 출처 |
|---|---|---|---|---|
| goose (동화 그림, 하얀 거위) | A white goose standing in a field of daisies. The goose is facing slig | Bigul Malayi | cc0 | https://wordpress.org/photos/photo/80967d8442/ |
| goose (실루엣, 두 다리가 벌어진 캐나다 거위) | Canada Goose walking 1 | D Coetzee | cc0 | https://www.flickr.com/photos/29507259@N02/3618364311 |
| turtle (실루엣 + 동화 그림) | Free sea turtle walking beach | (rawpixel) | cc0 | https://www.rawpixel.com/image/5912762/image-background-public-domain-ocean |
| crab (실루엣 + 동화 그림) | The red crab, also known as the Christmas Island red crab, is a specie | MD RUBEL MIA | cc0 | https://wordpress.org/photos/photo/73063db47e/ |

## 2026-11-26 다시 교체: 오리 (물갈퀴 발까지 보이게)
수컷 청둥오리 사진은 발끝이 풀에 묻혀 여전히 잘려 보임 → 자갈 위를 걷는 암컷 청둥오리. 실루엣과 동화 그림 같은 사진.
| id | 원본 제목 | 작가 | 라이선스 | 출처 |
|---|---|---|---|---|
| duck | Mallard duck walking close up | (rawpixel) | cc0 | https://www.rawpixel.com/image/6038091/photo-image-public-domain-nature-bird |

## 2026-11-26 교체: 사슴벌레 동화 그림 (옆모습)
실루엣은 예전 위에서 찍은 사진 그대로.
| id | 원본 제목 | 작가 | 라이선스 | 출처 |
|---|---|---|---|---|
| beetle (동화 그림) | Prosopocoilus bison cinctus | Philipp Hoenle | cc0 | https://www.inaturalist.org/photos/199956864 |

## 2026-11-26 추가: 남극 세계와 이글루
| id | 원본 제목 | 작가 | 라이선스 | 출처 |
|---|---|---|---|---|
| story/props/berg_a (빙산) | Iceberg | NOAASatellites | pdm | https://www.flickr.com/photos/125201706@N06/46664350725 |
| story/props/berg_b (푸른 빙산) | Icebergs | Henrique Vicente | cc0 | https://www.flickr.com/photos/51314820@N00/34177641420 |
| story/props/berg_c (푸른 얼음) | Iceberg Art, Iceland | The Intrepid Berkeley Explorer | pdm | https://www.flickr.com/photos/24826422@N00/20747001050 |
| story/props/igloo (이글루) | Igloo in Alert, Nunavut | US Embassy Canada | pdm | https://www.flickr.com/photos/38144472@N04/4555636256 |
- 눈밭·바다·눈 언덕은 다른 세계처럼 물감 띠로 칠함. 빙산·이글루는 그림 처리 뒤 크림빛을 걷어 얼음빛으로.
- props/heart.webp: 스크립트로 생성 (make_quest_props.py heart), 외부 출처 없음
- fonts/CormorantGaramond-*.woff2: Cormorant Garamond (Christian Thalmann), SIL OFL 1.1 — github.com/google/fonts/ofl/cormorantgaramond. 라틴 글자만 남김. 라이선스 OFL-CormorantGaramond.txt
- fonts/GowunBatang-Title.woff2: 고운바탕 (류양희), SIL OFL 1.1 — github.com/google/fonts/ofl/gowunbatang. 타이틀에 쓰는 글자만 남김. 라이선스 OFL-GowunBatang.txt
- fonts/NanumSquareNeo-Rg/Bd/Eb.woff2: 나눔스퀘어 네오 (네이버), SIL OFL 1.1 — hangeul.naver.com. 문서 페이지(docs/)에 씀. OTF를 woff2로 바꿈
