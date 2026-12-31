/* ============================================================
   MERIDIEL — Curated reference data + helpers
   ============================================================ */
  // Compact rows keep the offline fallback small. Each column is named below.
  const AIRPORTS = Object.fromEntries([
    ["SFO", "San Francisco", "San Francisco Intl", "United States", "us", 37.6213, -122.379],
    ["JFK", "New York", "John F. Kennedy", "United States", "us", 40.6413, -73.7781],
    ["HNL", "Honolulu", "Daniel K. Inouye", "United States", "us", 21.3187, -157.9225],
    ["LHR", "London", "Heathrow", "United Kingdom", "gb", 51.47, -0.4543],
    ["CDG", "Paris", "Charles de Gaulle", "France", "fr", 49.0097, 2.5479],
    ["FCO", "Rome", "Fiumicino", "Italy", "it", 41.8003, 12.2389],
    ["AMS", "Amsterdam", "Schiphol", "Netherlands", "nl", 52.3105, 4.7683],
    ["FRA", "Frankfurt", "Frankfurt am Main", "Germany", "de", 50.0379, 8.5622],
    ["BCN", "Barcelona", "El Prat", "Spain", "es", 41.2974, 2.0833],
    ["KEF", "Reykjavík", "Keflavík", "Iceland", "is", 63.985, -22.6056],
    ["IST", "Istanbul", "İstanbul", "Türkiye", "tr", 41.2753, 28.7519],
    ["CAI", "Cairo", "Cairo Intl", "Egypt", "eg", 30.1219, 31.4056],
    ["DXB", "Dubai", "Dubai Intl", "UAE", "ae", 25.2532, 55.3657],
    ["DEL", "Delhi", "Indira Gandhi", "India", "in", 28.5562, 77.1],
    ["BKK", "Bangkok", "Suvarnabhumi", "Thailand", "th", 13.69, 100.7501],
    ["SIN", "Singapore", "Changi", "Singapore", "sg", 1.3644, 103.9915],
    ["HKG", "Hong Kong", "Hong Kong Intl", "Hong Kong", "hk", 22.308, 113.9185],
    ["TPE", "Taipei", "Taoyuan", "Taiwan", "tw", 25.0777, 121.2328],
    ["NRT", "Tokyo", "Narita", "Japan", "jp", 35.772, 140.3929],
    ["ICN", "Seoul", "Incheon", "South Korea", "kr", 37.4602, 126.4407],
    ["SYD", "Sydney", "Kingsford Smith", "Australia", "au", -33.9399, 151.1753],
    ["AKL", "Auckland", "Auckland", "New Zealand", "nz", -37.0082, 174.785],
    ["GRU", "São Paulo", "Guarulhos", "Brazil", "br", -23.4356, -46.4731],
    ["EZE", "Buenos Aires", "Ezeiza", "Argentina", "ar", -34.8222, -58.5358],
    ["MEX", "Mexico City", "Benito Juárez", "Mexico", "mx", 19.4361, -99.0719],
    ["YVR", "Vancouver", "Vancouver Intl", "Canada", "ca", 49.1967, -123.1815],
    ["CPT", "Cape Town", "Cape Town Intl", "South Africa", "za", -33.9715, 18.6021],

    // ---- United States / Canada ----
    ["LAX", "Los Angeles", "Los Angeles Intl", "United States", "us", 33.9416, -118.4085],
    ["ORD", "Chicago", "O'Hare Intl", "United States", "us", 41.9742, -87.9073],
    ["ATL", "Atlanta", "Hartsfield–Jackson", "United States", "us", 33.6407, -84.4277],
    ["DFW", "Dallas", "Dallas/Fort Worth", "United States", "us", 32.8998, -97.0403],
    ["DEN", "Denver", "Denver Intl", "United States", "us", 39.8561, -104.6737],
    ["SEA", "Seattle", "Seattle–Tacoma Intl", "United States", "us", 47.4502, -122.3088],
    ["MIA", "Miami", "Miami Intl", "United States", "us", 25.7959, -80.287],
    ["BOS", "Boston", "Logan Intl", "United States", "us", 42.3656, -71.0096],
    ["IAD", "Washington", "Dulles Intl", "United States", "us", 38.9531, -77.4565],
    ["DCA", "Washington", "Reagan National", "United States", "us", 38.8512, -77.0402],
    ["PHX", "Phoenix", "Sky Harbor Intl", "United States", "us", 33.4352, -112.0101],
    ["LAS", "Las Vegas", "Harry Reid Intl", "United States", "us", 36.084, -115.1537],
    ["IAH", "Houston", "George Bush Intercontinental", "United States", "us", 29.9902, -95.3368],
    ["MCO", "Orlando", "Orlando Intl", "United States", "us", 28.4312, -81.3081],
    ["EWR", "Newark", "Newark Liberty", "United States", "us", 40.6895, -74.1745],
    ["DTW", "Detroit", "Detroit Metro", "United States", "us", 42.2124, -83.3534],
    ["MSP", "Minneapolis", "Minneapolis–St Paul", "United States", "us", 44.8848, -93.2223],
    ["PHL", "Philadelphia", "Philadelphia Intl", "United States", "us", 39.8744, -75.2424],
    ["CLT", "Charlotte", "Charlotte Douglas", "United States", "us", 35.2144, -80.9473],
    ["SAN", "San Diego", "San Diego Intl", "United States", "us", 32.7338, -117.1933],
    ["PDX", "Portland", "Portland Intl", "United States", "us", 45.5898, -122.5951],
    ["AUS", "Austin", "Austin–Bergstrom", "United States", "us", 30.1975, -97.6664],
    ["SLC", "Salt Lake City", "Salt Lake City Intl", "United States", "us", 40.7899, -111.9791],
    ["YYZ", "Toronto", "Toronto Pearson", "Canada", "ca", 43.6777, -79.6248],
    ["YUL", "Montreal", "Montréal–Trudeau", "Canada", "ca", 45.4706, -73.7408],
    ["YYC", "Calgary", "Calgary Intl", "Canada", "ca", 51.1315, -114.0106],
    ["YOW", "Ottawa", "Macdonald–Cartier", "Canada", "ca", 45.3225, -75.6692],

    // ---- Mexico / Caribbean / Central America ----
    ["CUN", "Cancún", "Cancún Intl", "Mexico", "mx", 21.0365, -86.8771],
    ["HAV", "Havana", "José Martí Intl", "Cuba", "cu", 22.9892, -82.4091],
    ["SJU", "San Juan", "Luis Muñoz Marín", "Puerto Rico", "pr", 18.4394, -66.0018],
    ["NAS", "Nassau", "Lynden Pindling Intl", "Bahamas", "bs", 25.0389, -77.4661],
    ["PUJ", "Punta Cana", "Punta Cana Intl", "Dominican Republic", "do", 18.5674, -68.3634],
    ["PTY", "Panama City", "Tocumen Intl", "Panama", "pa", 9.0714, -79.3835],

    // ---- South America ----
    ["BOG", "Bogotá", "El Dorado Intl", "Colombia", "co", 4.7016, -74.1469],
    ["LIM", "Lima", "Jorge Chávez Intl", "Peru", "pe", -12.0219, -77.1143],
    ["SCL", "Santiago", "Arturo Merino Benítez", "Chile", "cl", -33.393, -70.7858],
    ["UIO", "Quito", "Mariscal Sucre Intl", "Ecuador", "ec", -0.1292, -78.3575],
    ["CCS", "Caracas", "Simón Bolívar Intl", "Venezuela", "ve", 10.6013, -66.991],
    ["GIG", "Rio de Janeiro", "Galeão Intl", "Brazil", "br", -22.809, -43.2436],
    ["MVD", "Montevideo", "Carrasco Intl", "Uruguay", "uy", -34.8384, -56.0308],
    ["ASU", "Asunción", "Silvio Pettirossi", "Paraguay", "py", -25.24, -57.52],

    // ---- Europe ----
    ["MAD", "Madrid", "Adolfo Suárez Barajas", "Spain", "es", 40.4983, -3.5676],
    ["LIS", "Lisbon", "Humberto Delgado", "Portugal", "pt", 38.7813, -9.1359],
    ["OPO", "Porto", "Francisco Sá Carneiro", "Portugal", "pt", 41.2481, -8.6814],
    ["MUC", "Munich", "Franz Josef Strauss", "Germany", "de", 48.3538, 11.7861],
    ["ZRH", "Zurich", "Zurich Airport", "Switzerland", "ch", 47.4647, 8.5492],
    ["GVA", "Geneva", "Geneva Airport", "Switzerland", "ch", 46.2381, 6.1089],
    ["VIE", "Vienna", "Vienna Intl", "Austria", "at", 48.1103, 16.5697],
    ["CPH", "Copenhagen", "Copenhagen Airport", "Denmark", "dk", 55.618, 12.656],
    ["ARN", "Stockholm", "Arlanda", "Sweden", "se", 59.6519, 17.9186],
    ["OSL", "Oslo", "Gardermoen", "Norway", "no", 60.1976, 11.1004],
    ["HEL", "Helsinki", "Helsinki-Vantaa", "Finland", "fi", 60.3172, 24.9633],
    ["DUB", "Dublin", "Dublin Airport", "Ireland", "ie", 53.4213, -6.2701],
    ["BRU", "Brussels", "Brussels Airport", "Belgium", "be", 50.9014, 4.4844],
    ["WAW", "Warsaw", "Chopin Airport", "Poland", "pl", 52.1657, 20.9671],
    ["PRG", "Prague", "Václav Havel Airport", "Czechia", "cz", 50.1008, 14.26],
    ["BUD", "Budapest", "Ferenc Liszt Intl", "Hungary", "hu", 47.4298, 19.2611],
    ["ATH", "Athens", "Eleftherios Venizelos", "Greece", "gr", 37.9364, 23.9445],
    ["MXP", "Milan", "Malpensa", "Italy", "it", 45.6306, 8.7281],
    ["VCE", "Venice", "Marco Polo", "Italy", "it", 45.5053, 12.3519],
    ["MAN", "Manchester", "Manchester Airport", "United Kingdom", "gb", 53.3537, -2.275],
    ["EDI", "Edinburgh", "Edinburgh Airport", "United Kingdom", "gb", 55.95, -3.3725],
    ["LGW", "London", "Gatwick", "United Kingdom", "gb", 51.1537, -0.1821],
    ["NCE", "Nice", "Côte d'Azur", "France", "fr", 43.6584, 7.2159],
    ["LYS", "Lyon", "Saint-Exupéry", "France", "fr", 45.7256, 5.0811],

    // ---- Middle East ----
    ["DOH", "Doha", "Hamad Intl", "Qatar", "qa", 25.2609, 51.6138],
    ["AUH", "Abu Dhabi", "Zayed Intl", "UAE", "ae", 24.433, 54.6511],
    ["RUH", "Riyadh", "King Khalid Intl", "Saudi Arabia", "sa", 24.9576, 46.6988],
    ["JED", "Jeddah", "King Abdulaziz Intl", "Saudi Arabia", "sa", 21.6796, 39.1565],
    ["TLV", "Tel Aviv", "Ben Gurion", "Israel", "il", 32.0114, 34.8867],
    ["AMM", "Amman", "Queen Alia Intl", "Jordan", "jo", 31.7226, 35.9932],
    ["BEY", "Beirut", "Rafic Hariri Intl", "Lebanon", "lb", 33.8209, 35.4884],
    ["MCT", "Muscat", "Muscat Intl", "Oman", "om", 23.5933, 58.2844],
    ["KWI", "Kuwait City", "Kuwait Intl", "Kuwait", "kw", 29.2266, 47.9689],

    // ---- East / Southeast / South / Central Asia ----
    ["PEK", "Beijing", "Capital Intl", "China", "cn", 40.0799, 116.6031],
    ["PVG", "Shanghai", "Pudong Intl", "China", "cn", 31.1443, 121.8083],
    ["CAN", "Guangzhou", "Baiyun Intl", "China", "cn", 23.3924, 113.2988],
    ["SZX", "Shenzhen", "Bao'an Intl", "China", "cn", 22.6393, 113.8107],
    ["CTU", "Chengdu", "Tianfu Intl", "China", "cn", 30.3125, 104.4416],
    ["KUL", "Kuala Lumpur", "KLIA", "Malaysia", "my", 2.7456, 101.7099],
    ["CGK", "Jakarta", "Soekarno–Hatta", "Indonesia", "id", -6.1256, 106.6559],
    ["DPS", "Denpasar", "Ngurah Rai (Bali)", "Indonesia", "id", -8.7482, 115.1671],
    ["MNL", "Manila", "Ninoy Aquino Intl", "Philippines", "ph", 14.5086, 121.0194],
    ["HAN", "Hanoi", "Noi Bai Intl", "Vietnam", "vn", 21.2212, 105.8072],
    ["SGN", "Ho Chi Minh City", "Tan Son Nhat", "Vietnam", "vn", 10.8188, 106.652],
    ["PNH", "Phnom Penh", "Phnom Penh Intl", "Cambodia", "kh", 11.5466, 104.8441],
    ["RGN", "Yangon", "Yangon Intl", "Myanmar", "mm", 16.9073, 96.1332],
    ["DAC", "Dhaka", "Hazrat Shahjalal", "Bangladesh", "bd", 23.8433, 90.3978],
    ["KTM", "Kathmandu", "Tribhuvan Intl", "Nepal", "np", 27.6966, 85.3591],
    ["CMB", "Colombo", "Bandaranaike Intl", "Sri Lanka", "lk", 7.1808, 79.8841],
    ["KHI", "Karachi", "Jinnah Intl", "Pakistan", "pk", 24.9065, 67.1608],
    ["LHE", "Lahore", "Allama Iqbal Intl", "Pakistan", "pk", 31.5216, 74.4036],
    ["ISB", "Islamabad", "Islamabad Intl", "Pakistan", "pk", 33.5607, 72.8258],
    ["ULN", "Ulaanbaatar", "Chinggis Khaan Intl", "Mongolia", "mn", 47.6469, 106.8166],
    ["TAS", "Tashkent", "Tashkent Intl", "Uzbekistan", "uz", 41.2579, 69.2812],
    ["ALA", "Almaty", "Almaty Intl", "Kazakhstan", "kz", 43.3521, 77.0405],
    ["BOM", "Mumbai", "Chhatrapati Shivaji", "India", "in", 19.0896, 72.8656],
    ["BLR", "Bengaluru", "Kempegowda Intl", "India", "in", 13.1986, 77.7066],
    ["MAA", "Chennai", "Chennai Intl", "India", "in", 12.9941, 80.1709],
    ["CCU", "Kolkata", "Netaji Subhas Chandra Bose", "India", "in", 22.6547, 88.4467],
    ["HYD", "Hyderabad", "Rajiv Gandhi Intl", "India", "in", 17.2403, 78.4294],
    ["NGO", "Nagoya", "Chubu Centrair", "Japan", "jp", 34.8584, 136.8054],
    ["KIX", "Osaka", "Kansai Intl", "Japan", "jp", 34.4347, 135.244],
    ["FUK", "Fukuoka", "Fukuoka Airport", "Japan", "jp", 33.5859, 130.4506],
    ["CTS", "Sapporo", "New Chitose", "Japan", "jp", 42.7752, 141.6923],
    ["PUS", "Busan", "Gimhae Intl", "South Korea", "kr", 35.1795, 128.9382],
    ["KHH", "Kaohsiung", "Kaohsiung Intl", "Taiwan", "tw", 22.5771, 120.3499],

    // ---- Africa ----
    ["JNB", "Johannesburg", "O.R. Tambo Intl", "South Africa", "za", -26.1392, 28.246],
    ["NBO", "Nairobi", "Jomo Kenyatta Intl", "Kenya", "ke", -1.3192, 36.9278],
    ["LOS", "Lagos", "Murtala Muhammed", "Nigeria", "ng", 6.5774, 3.3212],
    ["ACC", "Accra", "Kotoka Intl", "Ghana", "gh", 5.6052, -0.1668],
    ["ADD", "Addis Ababa", "Bole Intl", "Ethiopia", "et", 8.9779, 38.7993],
    ["CMN", "Casablanca", "Mohammed V Intl", "Morocco", "ma", 33.3675, -7.59],
    ["TUN", "Tunis", "Tunis–Carthage", "Tunisia", "tn", 36.851, 10.2272],
    ["ALG", "Algiers", "Houari Boumediene", "Algeria", "dz", 36.691, 3.2154],
    ["DAR", "Dar es Salaam", "Julius Nyerere Intl", "Tanzania", "tz", -6.8781, 39.2026],
    ["KGL", "Kigali", "Kigali Intl", "Rwanda", "rw", -1.9686, 30.1395],

    // ---- Oceania ----
    ["MEL", "Melbourne", "Melbourne Airport", "Australia", "au", -37.669, 144.841],
    ["BNE", "Brisbane", "Brisbane Airport", "Australia", "au", -27.3842, 153.1175],
    ["PER", "Perth", "Perth Airport", "Australia", "au", -31.9385, 115.9672],
    ["ADL", "Adelaide", "Adelaide Airport", "Australia", "au", -34.9461, 138.5306],
    ["NAN", "Nadi", "Nadi Intl", "Fiji", "fj", -17.7554, 177.4434],
    ["CHC", "Christchurch", "Christchurch Intl", "New Zealand", "nz", -43.4894, 172.532],
    ["WLG", "Wellington", "Wellington Intl", "New Zealand", "nz", -41.3272, 174.805],

    // ---- More United States / Canada ----
    ["BWI", "Baltimore", "BWI Marshall", "United States", "us", 39.1774, -76.6684],
    ["RDU", "Raleigh", "Raleigh–Durham", "United States", "us", 35.8776, -78.7875],
    ["SAT", "San Antonio", "San Antonio Intl", "United States", "us", 29.5337, -98.4698],
    ["MSY", "New Orleans", "Louis Armstrong", "United States", "us", 29.9934, -90.258],
    ["TPA", "Tampa", "Tampa Intl", "United States", "us", 27.9755, -82.5332],
    ["JAX", "Jacksonville", "Jacksonville Intl", "United States", "us", 30.4941, -81.6879],
    ["BNA", "Nashville", "Nashville Intl", "United States", "us", 36.1263, -86.6774],
    ["STL", "St. Louis", "Lambert Intl", "United States", "us", 38.7487, -90.37],
    ["IND", "Indianapolis", "Indianapolis Intl", "United States", "us", 39.7173, -86.2944],
    ["OMA", "Omaha", "Eppley Airfield", "United States", "us", 41.3032, -95.8941],
    ["ABQ", "Albuquerque", "Sunport", "United States", "us", 35.0402, -106.6092],
    ["OAK", "Oakland", "Oakland Intl", "United States", "us", 37.7126, -122.2197],
    ["SJC", "San Jose", "Mineta San José", "United States", "us", 37.3639, -121.9289],
    ["SMF", "Sacramento", "Sacramento Intl", "United States", "us", 38.6954, -121.5908],
    ["ANC", "Anchorage", "Ted Stevens Intl", "United States", "us", 61.1743, -149.9982],
    ["BOI", "Boise", "Boise Airport", "United States", "us", 43.5644, -116.2228],
    ["YEG", "Edmonton", "Edmonton Intl", "Canada", "ca", 53.3097, -113.5801],
    ["YHZ", "Halifax", "Halifax Stanfield", "Canada", "ca", 44.8808, -63.5086],
    ["YWG", "Winnipeg", "Richardson Intl", "Canada", "ca", 49.91, -97.2399],

    // ---- More Mexico / Central America / Caribbean ----
    ["GDL", "Guadalajara", "Miguel Hidalgo", "Mexico", "mx", 20.5218, -103.3112],
    ["MTY", "Monterrey", "Del Norte Intl", "Mexico", "mx", 25.7785, -100.1069],
    ["SAL", "San Salvador", "El Salvador Intl", "El Salvador", "sv", 13.4409, -89.0557],
    ["GUA", "Guatemala City", "La Aurora Intl", "Guatemala", "gt", 14.5833, -90.5275],
    ["SJO", "San José", "Juan Santamaría", "Costa Rica", "cr", 9.9981, -84.2041],
    ["KIN", "Kingston", "Norman Manley Intl", "Jamaica", "jm", 17.9357, -76.7875],
    ["CUR", "Willemstad", "Curaçao Intl", "Curaçao", "cw", 12.1889, -68.9598],
    ["BGI", "Bridgetown", "Grantley Adams Intl", "Barbados", "bb", 13.0746, -59.4925],

    // ---- More South America ----
    ["FOR", "Fortaleza", "Pinto Martins", "Brazil", "br", -3.7763, -38.5326],
    ["REC", "Recife", "Guararapes Intl", "Brazil", "br", -8.1264, -34.9236],
    ["BSB", "Brasília", "Brasília Intl", "Brazil", "br", -15.8697, -47.9208],
    ["POA", "Porto Alegre", "Salgado Filho", "Brazil", "br", -29.9939, -51.1714],
    ["CWB", "Curitiba", "Afonso Pena", "Brazil", "br", -25.5285, -49.1758],
    ["VVI", "Santa Cruz", "Viru Viru Intl", "Bolivia", "bo", -17.6448, -63.1354],
    ["GYE", "Guayaquil", "José Joaquín Olmedo", "Ecuador", "ec", -2.1574, -79.8836],

    // ---- More Europe ----
    ["BER", "Berlin", "Brandenburg", "Germany", "de", 52.3667, 13.5033],
    ["HAM", "Hamburg", "Hamburg Airport", "Germany", "de", 53.6304, 9.9882],
    ["STR", "Stuttgart", "Stuttgart Airport", "Germany", "de", 48.6899, 9.222],
    ["CGN", "Cologne", "Cologne Bonn", "Germany", "de", 50.8659, 7.1427],
    ["DUS", "Düsseldorf", "Düsseldorf Airport", "Germany", "de", 51.2895, 6.7668],
    ["INN", "Innsbruck", "Innsbruck Airport", "Austria", "at", 47.2602, 11.344],
    ["ZAG", "Zagreb", "Zagreb Airport", "Croatia", "hr", 45.7429, 16.0688],
    ["LJU", "Ljubljana", "Jože Pučnik", "Slovenia", "si", 46.2237, 14.4576],
    ["SOF", "Sofia", "Sofia Airport", "Bulgaria", "bg", 42.6952, 23.4062],
    ["OTP", "Bucharest", "Henri Coandă", "Romania", "ro", 44.5711, 26.085],
    ["KRK", "Kraków", "John Paul II", "Poland", "pl", 50.0777, 19.7848],
    ["GDN", "Gdańsk", "Lech Wałęsa", "Poland", "pl", 54.3776, 18.4662],
    ["RIX", "Riga", "Riga Intl", "Latvia", "lv", 56.9236, 23.9711],
    ["VNO", "Vilnius", "Vilnius Airport", "Lithuania", "lt", 54.6341, 25.2858],
    ["TLL", "Tallinn", "Lennart Meri", "Estonia", "ee", 59.4133, 24.8328],
    ["LUX", "Luxembourg", "Findel Airport", "Luxembourg", "lu", 49.6233, 6.2044],
    ["BOD", "Bordeaux", "Mérignac", "France", "fr", 44.8283, -0.7156],
    ["TLS", "Toulouse", "Blagnac", "France", "fr", 43.6293, 1.3638],
    ["MRS", "Marseille", "Provence Airport", "France", "fr", 43.4393, 5.2214],
    ["BHX", "Birmingham", "Birmingham Airport", "United Kingdom", "gb", 52.4539, -1.748],
    ["GLA", "Glasgow", "Glasgow Airport", "United Kingdom", "gb", 55.8642, -4.4331],
    ["BFS", "Belfast", "Belfast Intl", "United Kingdom", "gb", 54.6575, -6.2158],
    ["SVQ", "Seville", "San Pablo", "Spain", "es", 37.418, -5.8931],
    ["BIO", "Bilbao", "Bilbao Airport", "Spain", "es", 43.3011, -2.9106],
    ["PMI", "Palma", "Palma de Mallorca", "Spain", "es", 39.5517, 2.7388],
    ["AGP", "Málaga", "Costa del Sol", "Spain", "es", 36.6749, -4.4991],
    ["VLC", "Valencia", "Valencia Airport", "Spain", "es", 39.4893, -0.4816],
    ["IBZ", "Ibiza", "Ibiza Airport", "Spain", "es", 38.8729, 1.3731],
    ["NAP", "Naples", "Capodichino", "Italy", "it", 40.886, 14.2908],
    ["BLQ", "Bologna", "Guglielmo Marconi", "Italy", "it", 44.5354, 11.2887],
    ["CTA", "Catania", "Fontanarossa", "Italy", "it", 37.4668, 15.0664],
    ["PSA", "Pisa", "Galileo Galilei", "Italy", "it", 43.6839, 10.3927],
    ["SPU", "Split", "Split Airport", "Croatia", "hr", 43.5389, 16.298],
    ["TIA", "Tirana", "Nënë Tereza", "Albania", "al", 41.4147, 19.7206],

    // ---- More Middle East ----
    ["BAH", "Manama", "Bahrain Intl", "Bahrain", "bh", 26.2708, 50.6336],
    ["MED", "Medina", "Prince Mohammad", "Saudi Arabia", "sa", 24.5534, 39.7051],
    ["DMM", "Dammam", "King Fahd Intl", "Saudi Arabia", "sa", 26.4712, 49.7979],

    // ---- More Africa ----
    ["MRU", "Port Louis", "Sir Seewoosagur", "Mauritius", "mu", -20.4302, 57.6836],
    ["SEZ", "Victoria", "Seychelles Intl", "Seychelles", "sc", -4.6743, 55.5218],
    ["ABJ", "Abidjan", "Félix-Houphouët", "Côte d'Ivoire", "ci", 5.2614, -3.9263],
    ["DKR", "Dakar", "Blaise Diagne", "Senegal", "sn", 14.6704, -17.073],
    ["LAD", "Luanda", "Quatro de Fevereiro", "Angola", "ao", -8.8584, 13.2312],
    ["WDH", "Windhoek", "Hosea Kutako", "Namibia", "na", -22.4799, 17.4709],
    ["GBE", "Gaborone", "Sir Seretse Khama", "Botswana", "bw", -24.5552, 25.9182],
    ["LUN", "Lusaka", "Kenneth Kaunda", "Zambia", "zm", -15.3308, 28.4527],
    ["HRE", "Harare", "Robert Gabriel Mugabe", "Zimbabwe", "zw", -17.9318, 31.0928],
    ["MPM", "Maputo", "Maputo Intl", "Mozambique", "mz", -25.9208, 32.5726],
    ["TNR", "Antananarivo", "Ivato Intl", "Madagascar", "mg", -18.7969, 47.4788],
    ["KRT", "Khartoum", "Khartoum Intl", "Sudan", "sd", 15.5895, 32.5532],

    // ---- More South / Central Asia ----
    ["AMD", "Ahmedabad", "Sardar Vallabhbhai", "India", "in", 23.0772, 72.6347],
    ["PNQ", "Pune", "Pune Airport", "India", "in", 18.5822, 73.9197],
    ["GOI", "Goa", "Dabolim Airport", "India", "in", 15.3808, 73.8314],
    ["COK", "Kochi", "Cochin Intl", "India", "in", 10.152, 76.4019],
    ["LKO", "Lucknow", "Chaudhary Charan", "India", "in", 26.7606, 80.8893],
    ["MLE", "Malé", "Velana Intl", "Maldives", "mv", 4.1917, 73.529],
    ["THR", "Tehran", "Imam Khomeini", "Iran", "ir", 35.4161, 51.1522],
    ["SHJ", "Sharjah", "Sharjah Intl", "UAE", "ae", 25.3286, 55.5172],

    // ---- More East / Southeast Asia ----
    ["XIY", "Xi'an", "Xianyang Intl", "China", "cn", 34.4471, 108.7517],
    ["WUH", "Wuhan", "Tianhe Intl", "China", "cn", 30.7838, 114.2081],
    ["NKG", "Nanjing", "Lukou Intl", "China", "cn", 31.742, 118.8622],
    ["HGH", "Hangzhou", "Xiaoshan Intl", "China", "cn", 30.2295, 120.4344],
    ["XMN", "Xiamen", "Gaoqi Intl", "China", "cn", 24.544, 118.1279],
    ["KMG", "Kunming", "Changshui Intl", "China", "cn", 25.1019, 102.9292],
    ["CKG", "Chongqing", "Jiangbei Intl", "China", "cn", 29.7192, 106.6417],
    ["TAE", "Taichung", "Taichung Intl", "Taiwan", "tw", 24.2647, 120.6224],
    ["CJU", "Jeju", "Jeju Intl", "South Korea", "kr", 33.5113, 126.493],
    ["OKA", "Okinawa", "Naha Airport", "Japan", "jp", 26.1958, 127.6459],
    ["HIJ", "Hiroshima", "Hiroshima Airport", "Japan", "jp", 34.4361, 132.9194],
    ["SDJ", "Sendai", "Sendai Airport", "Japan", "jp", 38.1397, 140.9169],
    ["VTE", "Vientiane", "Wattay Intl", "Laos", "la", 17.9883, 102.5633],
    ["BWN", "Bandar Seri Begawan", "Brunei Intl", "Brunei", "bn", 4.9442, 114.9283],
    ["CEB", "Cebu", "Mactan-Cebu", "Philippines", "ph", 10.3075, 123.9789],
    ["DVO", "Davao", "Francisco Bangoy", "Philippines", "ph", 7.1255, 125.6456],
    ["KCH", "Kuching", "Kuching Intl", "Malaysia", "my", 1.4847, 110.3468],
    ["BKI", "Kota Kinabalu", "Kota Kinabalu Intl", "Malaysia", "my", 5.9372, 116.0511],
    ["PEN", "Penang", "Penang Intl", "Malaysia", "my", 5.2971, 100.2769],
    ["SUB", "Surabaya", "Juanda Intl", "Indonesia", "id", -7.3798, 112.7869],
    ["UPG", "Makassar", "Sultan Hasanuddin", "Indonesia", "id", -5.0616, 119.5541],

    // ---- More Oceania / Pacific ----
    ["OOL", "Gold Coast", "Gold Coast Airport", "Australia", "au", -28.1644, 153.5047],
    ["CNS", "Cairns", "Cairns Airport", "Australia", "au", -16.8858, 145.7553],
    ["DRW", "Darwin", "Darwin Airport", "Australia", "au", -12.4147, 130.8767],
    ["HBA", "Hobart", "Hobart Airport", "Australia", "au", -42.8361, 147.5103],
    ["NOU", "Nouméa", "La Tontouta", "New Caledonia", "nc", -22.0146, 166.213],
    ["POM", "Port Moresby", "Jacksons Intl", "Papua New Guinea", "pg", -9.4433, 147.22],
    ["RAR", "Rarotonga", "Rarotonga Intl", "Cook Islands", "ck", -21.2027, -159.8055],
    ["VLI", "Port Vila", "Bauerfield Intl", "Vanuatu", "vu", -17.6993, 168.32],
    ["TBU", "Nuku'alofa", "Fua'amotu Intl", "Tonga", "to", -21.2412, -175.15],
    ["PPT", "Papeete", "Faa'a Intl", "French Polynesia", "pf", -17.5537, -149.607],

    // ---- More airports for cities with multiple hubs, sourced from OpenFlights ----
    ["LGA", "New York", "La Guardia", "United States", "us", 40.7772, -73.8726],
    ["HND", "Tokyo", "Haneda", "Japan", "jp", 35.5523, 139.78],
    ["LCY", "London", "London City", "United Kingdom", "gb", 51.5053, 0.0553],
    ["STN", "London", "Stansted", "United Kingdom", "gb", 51.885, 0.235],
    ["LTN", "London", "Luton", "United Kingdom", "gb", 51.8747, -0.3683],
    ["ORY", "Paris", "Paris-Orly", "France", "fr", 48.7233, 2.3794],
    ["SVO", "Moscow", "Sheremetyevo", "Russia", "ru", 55.9726, 37.4146],
    ["DME", "Moscow", "Domodedovo", "Russia", "ru", 55.4088, 37.9063],
    ["VKO", "Moscow", "Vnukovo", "Russia", "ru", 55.5915, 37.2615],
    ["LIN", "Milan", "Linate", "Italy", "it", 45.4451, 9.2767],
    ["MDW", "Chicago", "Midway", "United States", "us", 41.786, -87.7524],
    ["HOU", "Houston", "William P. Hobby", "United States", "us", 29.6454, -95.2789],
    ["SHA", "Shanghai", "Hongqiao Intl", "China", "cn", 31.1979, 121.336],
    ["GMP", "Seoul", "Gimpo Intl", "South Korea", "kr", 37.5583, 126.791],
    ["ITM", "Osaka", "Itami", "Japan", "jp", 34.7855, 135.438],
    ["CGH", "São Paulo", "Congonhas", "Brazil", "br", -23.6261, -46.6564],
    ["SDU", "Rio de Janeiro", "Santos Dumont", "Brazil", "br", -22.9105, -43.1631],
    ["AEP", "Buenos Aires", "Aeroparque Jorge Newbery", "Argentina", "ar", -34.5592, -58.4156],
    ["YTZ", "Toronto", "Billy Bishop City Centre", "Canada", "ca", 43.6275, -79.3962],
    ["PKX", "Beijing", "Daxing Intl", "China", "cn", 39.5099, 116.4109],
    ["DMK", "Bangkok", "Don Mueang Intl", "Thailand", "th", 13.9126, 100.607],
    ["TSA", "Taipei", "Songshan", "Taiwan", "tw", 25.0694, 121.552],
    ["SAW", "Istanbul", "Sabiha Gökçen", "Turkey", "tr", 40.8986, 29.3092],
    ["CRK", "Angeles City", "Clark Intl", "Philippines", "ph", 15.186, 120.56],
    ["DWC", "Dubai", "Al Maktoum Intl", "UAE", "ae", 24.8964, 55.1614],
    ["FLL", "Fort Lauderdale", "Fort Lauderdale–Hollywood", "United States", "us", 26.0726, -80.1527],
    ["BUF", "Buffalo", "Buffalo Niagara Intl", "United States", "us", 42.9405, -78.7322],
    ["YQB", "Québec City", "Jean Lesage Intl", "Canada", "ca", 46.7911, -71.3933],
    ["PVR", "Puerto Vallarta", "Puerto Vallarta Intl", "Mexico", "mx", 20.6801, -105.254],
    ["SJD", "Los Cabos", "Los Cabos Intl", "Mexico", "mx", 23.1518, -109.721],
    ["MZT", "Mazatlán", "Mazatlán Intl", "Mexico", "mx", 23.1614, -106.266],
    ["HAK", "Haikou", "Meilan Intl", "China", "cn", 19.9349, 110.459],
    ["PIT", "Pittsburgh", "Pittsburgh Intl", "United States", "us", 40.4915, -80.2329],
    ["MCI", "Kansas City", "Kansas City Intl", "United States", "us", 39.2976, -94.7139],
    ["CLE", "Cleveland", "Cleveland Hopkins", "United States", "us", 41.4117, -81.8498],
    ["MEM", "Memphis", "Memphis Intl", "United States", "us", 35.0424, -89.9767],
    ["ORF", "Norfolk", "Norfolk Intl", "United States", "us", 36.8946, -76.2012],
    ["YXE", "Saskatoon", "Saskatoon Intl", "Canada", "ca", 52.1708, -106.7],
    ["YQR", "Regina", "Regina Intl", "Canada", "ca", 50.4319, -104.666],
    ["GSO", "Greensboro", "Piedmont Triad Intl", "United States", "us", 36.0978, -79.9373],
    ["CHS", "Charleston", "Charleston Intl", "United States", "us", 32.8986, -80.0405],
    ["SAV", "Savannah", "Savannah/Hilton Head Intl", "United States", "us", 32.1276, -81.2021],
    ["MYR", "Myrtle Beach", "Myrtle Beach Intl", "United States", "us", 33.6797, -78.9283],
  ].map(([code, city, name, country, cc, lat, lng]) => [code, { city, name, country, cc, lat, lng }]));

  // ---- Airlines: real carriers + IATA code, for the airline autocomplete ----
  const AIRLINES = [
    // Star Alliance
    ["UA", "United Airlines"], ["LH", "Lufthansa"],
    ["AC", "Air Canada"], ["SQ", "Singapore Airlines"],
    ["NH", "ANA"], ["TG", "Thai Airways"],
    ["TK", "Turkish Airlines"], ["LX", "Swiss"],
    ["OS", "Austrian Airlines"], ["SK", "SAS"],
    ["CA", "Air China"], ["BR", "EVA Air"],
    ["OZ", "Asiana Airlines"], ["AI", "Air India"],
    ["AV", "Avianca"], ["CM", "Copa Airlines"],
    ["MS", "EgyptAir"], ["ET", "Ethiopian Airlines"],
    ["LO", "LOT Polish Airlines"], ["SA", "South African Airways"],
    ["TP", "TAP Air Portugal"], ["SN", "Brussels Airlines"],
    ["NZ", "Air New Zealand"], ["ZH", "Shenzhen Airlines"],
    // oneworld
    ["AA", "American Airlines"], ["BA", "British Airways"],
    ["CX", "Cathay Pacific"], ["QF", "Qantas"],
    ["JL", "Japan Airlines"], ["QR", "Qatar Airways"],
    ["AY", "Finnair"], ["IB", "Iberia"],
    ["MH", "Malaysia Airlines"], ["RJ", "Royal Jordanian"],
    ["AT", "Royal Air Maroc"], ["UL", "SriLankan Airlines"],
    ["FJ", "Fiji Airways"], ["AS", "Alaska Airlines"],
    // SkyTeam
    ["DL", "Delta Air Lines"], ["AF", "Air France"],
    ["KL", "KLM"], ["KE", "Korean Air"],
    ["MU", "China Eastern"], ["CZ", "China Southern"],
    ["SU", "Aeroflot"], ["AM", "Aeroméxico"],
    ["UX", "Air Europa"], ["GA", "Garuda Indonesia"],
    ["KQ", "Kenya Airways"], ["ME", "Middle East Airlines"],
    ["SV", "Saudia"], ["VN", "Vietnam Airlines"],
    ["MF", "Xiamen Airlines"],
    // Middle East / Gulf
    ["EK", "Emirates"], ["EY", "Etihad Airways"],
    ["FZ", "flydubai"], ["G9", "Air Arabia"],
    ["GF", "Gulf Air"], ["WY", "Oman Air"],
    ["KU", "Kuwait Airways"], ["LY", "El Al"],
    // Low-cost / regional Americas
    ["WN", "Southwest Airlines"], ["B6", "JetBlue"],
    ["NK", "Spirit Airlines"], ["F9", "Frontier Airlines"],
    ["VS", "Virgin Atlantic"], ["VA", "Virgin Australia"],
    ["LA", "LATAM Airlines"], ["G3", "GOL Linhas Aéreas"],
    ["AD", "Azul Brazilian Airlines"], ["Y4", "Volaris"],
    // Low-cost Europe
    ["FR", "Ryanair"], ["U2", "easyJet"],
    ["W6", "Wizz Air"], ["DY", "Norwegian"],
    ["VY", "Vueling"], ["FI", "Icelandair"],
    ["GL", "Air Greenland"], ["JU", "Air Serbia"],
    // Asia-Pacific carriers (Taiwan-relevant + regional)
    ["CI", "China Airlines"], ["JX", "STARLUX Airlines"],
    ["B7", "Uni Air"], ["IT", "Tigerair Taiwan"],
    ["HX", "Hong Kong Airlines"], ["UO", "HK Express"],
    ["AK", "AirAsia"], ["TR", "Scoot"],
    ["6E", "IndiGo"], ["SG", "SpiceJet"],
    ["UK", "Vistara"], ["JQ", "Jetstar"],
    ["MM", "Peach Aviation"], ["7C", "Jeju Air"],
    ["BX", "Air Busan"], ["TW", "T'way Air"],
    ["PR", "Philippine Airlines"], ["5J", "Cebu Pacific"],
    ["FD", "Thai AirAsia"], ["DD", "Nok Air"],
    ["PG", "Bangkok Airways"],
    // South / Central Asia + Africa
    ["PK", "Pakistan International"], ["BG", "Biman Bangladesh"],
    ["RA", "Nepal Airlines"], ["KC", "Air Astana"],
    ["HY", "Uzbekistan Airways"],
  ].map(([code, name]) => ({ code, name }));
  const AIRLINE_CODES = new Map(AIRLINES.map((a) => [a.code, a.name]));

  // ---- Flights (chronological). dist/dur derived where dur omitted ----
  const RAW = [];  // your own flights are added in-app and saved to your browser

  // ---- Haversine (km) ----
  function distKm(a, b) {
    const R = 6371, toRad = (x) => x * Math.PI / 180;
    const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
    const s = Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(s)));
  }
  // Rough flight time: taxi/climb overhead + cruise ~ 820 km/h
  function durMin(km) { return Math.round(35 + (km / 820) * 60); }

  const FLIGHTS = RAW.map((f, i) => {
    const A = AIRPORTS[f.o], B = AIRPORTS[f.d];
    const km = distKm(A, B);
    return {
      id: i + 1,
      ...f,
      from: { code: f.o, ...A },
      to:   { code: f.d, ...B },
      km,
      miles: Math.round(km * 0.621371),
      dur: durMin(km),
      year: +f.date.slice(0, 4),
    };
  });

  // Guarantees a flight carries embedded from/to airport objects. Older-schema
  // records (or a partial sync) may only have the o/d codes; without this,
  // every consumer that reads f.from.country / f.from.code — the stats, the
  // flag wall, the flight log, the globe arcs — would throw on the first such
  // record and take the whole app's render down with it. Fills from/to from
  // the AIRPORTS table by code; if even that isn't possible, leaves them as
  // safe empty stubs rather than undefined.
  const EMPTY_AP = { code: "", city: "", name: "", country: "", cc: "", lat: NaN, lng: NaN };
  function hydrateEndpoint(point, code) {
    if (point && isFinite(point.lat) && isFinite(point.lng)) return point;
    const a = code && AIRPORTS[code];
    if (a) return { code, ...a };
    return { ...EMPTY_AP, code: code || "" };
  }
  function hydrateFlight(f) {
    if (!f) return f;
    const from = hydrateEndpoint(f.from, f.o || (f.from && f.from.code));
    const to = hydrateEndpoint(f.to, f.d || (f.to && f.to.code));
    // Older logs may have only the date and airport codes. Derive missing
    // values for display without changing the original or overriding actuals.
    if (from === f.from && to === f.to && [f.km, f.miles, f.dur, f.year].every(Number.isFinite)) return f;
    const flight = { ...f, from, to };
    if (!Number.isFinite(f.year) && /^\d{4}-/.test(f.date)) flight.year = +f.date.slice(0, 4);
    const km = Number.isFinite(f.km) ? f.km : distKm(from, to);
    if (Number.isFinite(km)) {
      flight.km = km;
      if (!Number.isFinite(f.miles)) flight.miles = Math.round(km * 0.621371);
      if (!Number.isFinite(f.dur)) flight.dur = durMin(km);
    }
    return flight;
  }

  // ---- Aggregate stats ----
  function statsFor(flights) {
    const countries = new Set(), airports = new Set();
    let km = 0, min = 0;
    flights.forEach((raw) => {
      const f = hydrateFlight(raw);
      km += f.km || 0; min += f.dur || 0;
      if (f.from.country) countries.add(f.from.country);
      if (f.to.country) countries.add(f.to.country);
      if (f.from.code) airports.add(f.from.code);
      if (f.to.code) airports.add(f.to.code);
    });
    return {
      flights: flights.length,
      miles: Math.round(km * 0.621371),
      km,
      hours: +(min / 60).toFixed(0),
      countries: countries.size,
      airports: airports.size,
      // earth circumference ~40075 km
      laps: +(km / 40075).toFixed(1),
    };
  }

  // Unique countries with a representative airport (for flag wall)
  function countryList(flights) {
    const map = new Map();
    flights.forEach((raw) => {
      const f = hydrateFlight(raw);
      [f.from, f.to].forEach((p) => {
        if (p && p.country && !map.has(p.country)) map.set(p.country, { country: p.country, cc: p.cc, city: p.city, first: f.date });
      });
    });
    return [...map.values()].sort((a, b) => a.country.localeCompare(b.country));
  }


  // ---- Country name -> ISO 3166-1 alpha-2, for expanding AIRPORTS below ----
  const COUNTRY_ISO = {
    "Afghanistan": "af",
    "Albania": "al",
    "Algeria": "dz",
    "American Samoa": "as",
    "Angola": "ao",
    "Anguilla": "ai",
    "Antarctica": "aq",
    "Antigua and Barbuda": "ag",
    "Argentina": "ar",
    "Armenia": "am",
    "Aruba": "aw",
    "Ashmore and Cartier Islands": "at",
    "Australia": "au",
    "Austria": "at",
    "Azerbaijan": "az",
    "Bahamas": "bs",
    "Bahrain": "bh",
    "Baker Island": "fq",
    "Bangladesh": "bd",
    "Barbados": "bb",
    "Belarus": "by",
    "Belgium": "be",
    "Belize": "bz",
    "Benin": "bj",
    "Bermuda": "bm",
    "Bhutan": "bt",
    "Bolivia": "bo",
    "Bonaire, Saint Eustatius and Saba": "bq",
    "Bosnia and Herzegovina": "ba",
    "Botswana": "bw",
    "Bouvet Island": "bv",
    "Brazil": "br",
    "British Indian Ocean Territory": "io",
    "British Virgin Islands": "vg",
    "Brunei Darussalam": "bn",
    "Bulgaria": "bg",
    "Burkina Faso": "bf",
    "Burundi": "bi",
    "Cabo Verde": "cv",
    "Cambodia": "kh",
    "Cameroon": "cm",
    "Canada": "ca",
    "Cayman Islands": "ky",
    "Central African Republic": "cf",
    "Chad": "td",
    "Chile": "cl",
    "China": "cn",
    "Christmas Island": "cx",
    "Clipperton Island": "ip",
    "Cocos (Keeling) Islands": "cc",
    "Colombia": "co",
    "Comoros": "km",
    "Congo (Brazzaville)": "cg",
    "Congo (Kinshasa)": "cd",
    "Congo Republic": "cg",
    "Cook Islands": "ck",
    "Coral Sea Islands": "cr",
    "Costa Rica": "cr",
    "Cote d'Ivoire": "ci",
    "Croatia": "hr",
    "Cuba": "cu",
    "Cyprus": "cy",
    "Czech Republic": "cz",
    "DR Congo": "cd",
    "Denmark": "dk",
    "Djibouti": "dj",
    "Dominica": "dm",
    "Dominican Republic": "do",
    "East Timor": "tl",
    "Ecuador": "ec",
    "Egypt": "eg",
    "El Salvador": "sv",
    "Equatorial Guinea": "gq",
    "Eritrea": "er",
    "Estonia": "ee",
    "Eswatini": "sz",
    "Ethiopia": "et",
    "Europa Island": "eu",
    "Faeroe Islands": "fo",
    "Falkland Islands": "fk",
    "Fiji": "fj",
    "Finland": "fi",
    "France": "fr",
    "French Guiana": "gf",
    "French Polynesia": "pf",
    "French Southern Territories": "tf",
    "Gabon": "ga",
    "Gambia": "gm",
    "Georgia": "ge",
    "Germany": "de",
    "Ghana": "gh",
    "Gibraltar": "gi",
    "Glorioso Islands": "go",
    "Greece": "gr",
    "Greenland": "gl",
    "Grenada": "gd",
    "Guadeloupe": "gp",
    "Guam": "gu",
    "Guatemala": "gt",
    "Guernsey": "gg",
    "Guinea": "gn",
    "Guinea-Bissau": "gw",
    "Guyana": "gy",
    "Haiti": "ht",
    "Heard and McDonald Islands": "hm",
    "Honduras": "hn",
    "Hong Kong": "hk",
    "Howland Island": "hq",
    "Hungary": "hu",
    "Iceland": "is",
    "India": "in",
    "Indonesia": "id",
    "Iran": "ir",
    "Iraq": "iq",
    "Ireland": "ie",
    "Isle of Man": "im",
    "Israel": "il",
    "Italy": "it",
    "Ivory Coast": "ci",
    "Jamaica": "jm",
    "Jan Mayen": "jn",
    "Japan": "jp",
    "Jarvis Island": "dq",
    "Jersey": "je",
    "Johnston Atoll": "jq",
    "Jordan": "jo",
    "Juan de Nova Island": "ju",
    "Kazakhstan": "kz",
    "Kenya": "ke",
    "Kingman Reef": "kq",
    "Kiribati": "ki",
    "Kuwait": "kw",
    "Kyrgyz Republic": "kg",
    "Laos": "la",
    "Latvia": "lv",
    "Lebanon": "lb",
    "Lesotho": "ls",
    "Liberia": "lr",
    "Libya": "ly",
    "Lithuania": "lt",
    "Luxembourg": "lu",
    "Macao": "mo",
    "Macau": "mo",
    "Macedonia": "mk",
    "Madagascar": "mg",
    "Malawi": "mw",
    "Malaysia": "my",
    "Maldives": "mv",
    "Mali": "ml",
    "Malta": "mt",
    "Marshall Islands": "mh",
    "Martinique": "mq",
    "Mauritania": "mr",
    "Mauritius": "mu",
    "Mayotte": "yt",
    "Mexico": "mx",
    "Micronesia": "fm",
    "Micronesia, Fed. Sts.": "fm",
    "Midway Islands": "mq",
    "Moldova": "md",
    "Monaco": "mc",
    "Mongolia": "mn",
    "Montenegro": "me",
    "Montserrat": "ms",
    "Morocco": "ma",
    "Mozambique": "mz",
    "Myanmar": "mm",
    "Namibia": "na",
    "Nauru": "nr",
    "Navassa Island": "bq",
    "Nepal": "np",
    "Netherlands": "nl",
    "Netherlands Antilles": "an",
    "New Caledonia": "nc",
    "New Zealand": "nz",
    "Nicaragua": "ni",
    "Niger": "ne",
    "Nigeria": "ng",
    "Niue": "nu",
    "Norfolk Island": "nf",
    "North Korea": "kp",
    "Northern Mariana Islands": "mp",
    "Norway": "no",
    "Oman": "om",
    "Pakistan": "pk",
    "Palau": "pw",
    "Palestine": "ps",
    "Palmyra Atoll": "lq",
    "Panama": "pa",
    "Papua New Guinea": "pg",
    "Paracel Islands": "pf",
    "Paraguay": "py",
    "Peru": "pe",
    "Philippines": "ph",
    "Pitcairn": "pn",
    "Poland": "pl",
    "Portugal": "pt",
    "Puerto Rico": "pr",
    "Qatar": "qa",
    "Reunion": "re",
    "Romania": "ro",
    "Russia": "ru",
    "Rwanda": "rw",
    "Samoa": "ws",
    "Sao Tome and Principe": "st",
    "Saudi Arabia": "sa",
    "Senegal": "sn",
    "Serbia": "rs",
    "Seychelles": "sc",
    "Sierra Leone": "sl",
    "Singapore": "sg",
    "Slovakia": "sk",
    "Slovenia": "si",
    "Solomon Islands": "sb",
    "Somalia": "so",
    "South Africa": "za",
    "South Georgia and South Sandwich Is.": "gs",
    "South Korea": "kr",
    "South Sudan": "ss",
    "Spain": "es",
    "Spratly Islands": "pg",
    "Sri Lanka": "lk",
    "St. Helena": "sh",
    "St. Kitts and Nevis": "kn",
    "St. Lucia": "lc",
    "St. Pierre and Miquelon": "pm",
    "St. Vincent and the Grenadines": "vc",
    "Sudan": "sd",
    "Suriname": "sr",
    "Svalbard and Jan Mayen Islands": "sj",
    "Swaziland": "sz",
    "Sweden": "se",
    "Switzerland": "ch",
    "Syria": "sy",
    "Taiwan": "tw",
    "Tajikistan": "tj",
    "Tanzania": "tz",
    "Thailand": "th",
    "Timor-Leste": "tl",
    "Togo": "tg",
    "Tokelau": "tk",
    "Tonga": "to",
    "Trinidad and Tobago": "tt",
    "Tromelin Island": "te",
    "Tunisia": "tn",
    "Turkey": "tr",
    "Turkmenistan": "tm",
    "Turks and Caicos Islands": "tc",
    "Tuvalu": "tv",
    "Uganda": "ug",
    "Ukraine": "ua",
    "United Arab Emirates": "ae",
    "United Kingdom": "gb",
    "United States": "us",
    "United States Virgin Islands": "vi",
    "Uruguay": "uy",
    "Uzbekistan": "uz",
    "Vanuatu": "vu",
    "Venezuela": "ve",
    "Vietnam": "vn",
    "Virgin Islands": "vi",
    "Wake Island": "wq",
    "Wallis and Futuna Islands": "wf",
    "Western Sahara": "eh",
    "Yemen": "ye",
    "Zambia": "zm",
    "Zimbabwe": "zw",
    // A few OpenFlights "Country" spellings that differ from the ISO list above.
    "Saint Helena": "sh", "Cape Verde": "cv", "Saint Pierre and Miquelon": "pm",
    "Wallis and Futuna": "wf", "Saint Kitts and Nevis": "kn", "Saint Lucia": "lc",
    "Saint Vincent and the Grenadines": "vc", "Kyrgyzstan": "kg",
    "Faroe Islands": "fo", "Burma": "mm", "Brunei": "bn",
  };

  // ---- Full-world airport database, merged in at runtime ----
  // AIRPORTS above is a hand-picked, always-available fallback (curated
  // names, instant on load, no network needed). This fetches our pinned copy
  // OpenFlights database (~6000 airports with IATA codes) and merges in every
  // code we don't already have — so first-run search still works instantly,
  // and everyone gets full world coverage within a second or two, without
  // shipping several hundred KB of airport data in this file. The pinned
  // same-origin response has an immutable HTTP cache; duplicating the parsed
  // payload in localStorage would waste the small quota reserved for flights.
  const AIRPORTS_DB_URL = "data/openflights-airports.dat?v=20260716m";
  const LEGACY_REFERENCE_CACHE_KEYS = ["fa-airports-db-v2", "fa-airlines-db-v2"];

  // Keep non-critical parsing and network work off the interaction path. The
  // curated lists already work immediately; the full databases are requested
  // only when the add-flight workflow actually needs global search coverage.
  // A caller that is actively waiting on the data (the CSV import) flips this
  // on: idle callbacks can starve behind the spinning globe for tens of
  // seconds on phones, so urgent loads use plain timers instead.
  let urgentReferenceLoad = false;
  function deferIdle(fn) {
    if (urgentReferenceLoad) setTimeout(fn, 0);
    else if (typeof requestIdleCallback === "function") requestIdleCallback(fn, { timeout: 3000 });
    else setTimeout(fn, 1200);
  }

  function parseCsvLine(line) {
    const out = [];
    let field = "", inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (inQuotes) {
        if (c === '"') {
          if (line[i + 1] === '"') { field += '"'; i++; }
          else inQuotes = false;
        } else field += c;
      } else if (c === '"') {
        inQuotes = true;
      } else if (c === ",") {
        out.push(field); field = "";
      } else {
        field += c;
      }
    }
    out.push(field);
    return out;
  }

  // Processes a big line array in small time-boxed slices (via
  // requestIdleCallback, falling back to setTimeout where it's unavailable,
  // e.g. Safari) so parsing several thousand CSV rows never blocks the main
  // thread for more than a few ms at a stretch — measured ~50ms if done in
  // one synchronous pass, enough to visibly stutter the globe/animations.
  function processLinesChunked(lines, perLine) {
    return new Promise((resolve) => {
      let i = 0;
      const now = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());
      const schedule = (cb) => (typeof requestIdleCallback === "function" && !urgentReferenceLoad
        ? requestIdleCallback(cb, { timeout: 200 })
        : setTimeout(cb, 0));
      function step() {
        const start = now();
        while (i < lines.length) {
          perLine(lines[i]);
          i++;
          if (now() - start > 6) break; // yield back after ~6ms of work
        }
        if (i < lines.length) schedule(step);
        else resolve();
      }
      schedule(step);
    });
  }

  // Parses OpenFlights' airports.dat rows (id,name,city,country,iata,icao,
  // lat,lng,alt,tz,dst,tzdb,type,source), keeping only codes we don't
  // already have.
  export async function mergeAirportRows(text) {
    const added = {};
    const lines = text.split("\n");
    await processLinesChunked(lines, (rawLine) => {
      const line = rawLine.trim();
      if (!line) return;
      const row = parseCsvLine(line);
      const iata = row[4];
      if (!/^[A-Z]{3}$/.test(iata) || AIRPORTS[iata]) return;
      if (row[12] && row[12] !== "airport") return;
      const lat = parseFloat(row[6]), lng = parseFloat(row[7]);
      if (!isFinite(lat) || !isFinite(lng)) return;
      const country = row[3] || "";
      added[iata] = { city: row[2] || iata, name: row[1] || iata, country, cc: COUNTRY_ISO[country] || "", lat, lng };
    });
    Object.assign(AIRPORTS, added);
  }

  let airportDatabasePromise = null;
  function loadFullAirportDatabase() {
    if (airportDatabasePromise) return airportDatabasePromise;

    airportDatabasePromise = new Promise((resolve) => deferIdle(resolve))
      .then(() => fetch(AIRPORTS_DB_URL))
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error("HTTP " + r.status))))
      .then((text) => mergeAirportRows(text))
      .catch(() => { /* offline or blocked — the curated ~316 above still work fine */ });
    return airportDatabasePromise;
  }

  // ---- Full airline list, merged in at runtime (same approach as airports) ----
  // OpenFlights' airlines.dat also carries a lot of defunct operators and
  // duplicate/reused codes, so this only fills in codes our curated list
  // doesn't already have, and only ones flagged "active" — the curated list
  // still wins on any conflict (e.g. JX staying STARLUX Airlines).
  const AIRLINES_DB_URL = "data/openflights-airlines.dat?v=20260716m";

  export async function mergeAirlineRows(text) {
    const added = [];
    const seen = new Set(AIRLINES.map((a) => a.code));
    const lines = text.split("\n");
    await processLinesChunked(lines, (rawLine) => {
      const line = rawLine.trim();
      if (!line) return;
      const row = parseCsvLine(line);
      // id,name,alias,iata,icao,callsign,country,active
      const iata = row[3], active = row[7];
      if (active !== "Y" || !/^[A-Z0-9]{2}$/.test(iata) || seen.has(iata)) return;
      seen.add(iata);
      added.push({ code: iata, name: row[1] || iata });
    });
    added.forEach((a) => { AIRLINES.push(a); AIRLINE_CODES.set(a.code, a.name); });
    return added;
  }

  let airlineDatabasePromise = null;
  function loadFullAirlineDatabase() {
    if (airlineDatabasePromise) return airlineDatabasePromise;

    airlineDatabasePromise = new Promise((resolve) => deferIdle(resolve))
      .then(() => fetch(AIRLINES_DB_URL))
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error("HTTP " + r.status))))
      .then((text) => mergeAirlineRows(text))
      .catch(() => { /* offline or blocked — the curated ~105 above still work fine */ });
    return airlineDatabasePromise;
  }

  function removeLegacyReferenceCaches() {
    try {
      LEGACY_REFERENCE_CACHE_KEYS.forEach((key) => localStorage.removeItem(key));
    } catch (e) { /* private/blocked storage — nothing needs to be persisted */ }
  }

  let referenceDataPromise = null;
  function loadReferenceData(options) {
    if (options && options.urgent) urgentReferenceLoad = true;
    if (!referenceDataPromise) {
      removeLegacyReferenceCaches();
      referenceDataPromise = Promise.all([
        loadFullAirportDatabase(),
        loadFullAirlineDatabase(),
      ]).then(() => undefined);
    }
    return referenceDataPromise;
  }

  const YEARS = [...new Set(FLIGHTS.map((f) => f.year))].sort();

  // Derive identity from the actual flights instead of hard-coded demo values.
  function sinceOf(flights) {
    const years = flights.map((f) => f.year).filter(Number.isFinite);
    return years.length ? Math.min(...years) : new Date().getFullYear();
  }
  function homeOf(flights) {
    if (!flights.length) return "—";
    const count = {};
    flights.forEach((f) => { count[f.o] = (count[f.o] || 0) + 1; });
    return Object.keys(count).sort((a, b) => count[b] - count[a])[0];
  }

  export const ATLAS = {
    AIRPORTS, AIRLINES, AIRLINE_CODES, FLIGHTS, YEARS,
    statsFor, countryList, distKm, durMin, sinceOf, homeOf, hydrateFlight, loadReferenceData,
    // name/handle fall back to these only when not signed in; a Google login overrides them.
    profile: { name: "Traveler", handle: "@traveler", home: "—", since: new Date().getFullYear() },
  };
