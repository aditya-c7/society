import type { CropCategoryGroup, CropDictionaryEntry, LocationData, MspRecord } from './types';

// All 28 Indian States and 8 Union Territories with major agricultural districts
export const INDIAN_LOCATIONS: LocationData = {
  'Andhra Pradesh': ['Anantapur', 'Chittoor', 'East Godavari', 'Guntur', 'Krishna', 'Kurnool', 'Nellore', 'Prakasam', 'Srikakulam', 'Visakhapatnam', 'Vizianagaram', 'West Godavari', 'YSR Kadapa'],
  'Arunachal Pradesh': ['Anjaw', 'Changlang', 'Dibang Valley', 'East Kameng', 'East Siang', 'Kra Daadi', 'Kurung Kumey', 'Lohit', 'Longding', 'Lower Dibang Valley', 'Lower Siang', 'Lower Subansiri', 'Namsai', 'Papum Pare', 'Siang', 'Tawang', 'Tirap', 'Upper Siang', 'Upper Subansiri', 'West Kameng', 'West Siang'],
  'Assam': ['Baksa', 'Barpeta', 'Biswanath', 'Bongaigaon', 'Cachar', 'Charaideo', 'Chirang', 'Darrang', 'Dhemaji', 'Dhubri', 'Dibrugarh', 'Dima Hasao', 'Goalpara', 'Golaghat', 'Hailakandi', 'Hojai', 'Jorhat', 'Kamrup', 'Kamrup Metropolitan', 'Karbi Anglong', 'Karimganj', 'Kokrajhar', 'Lakhimpur', 'Majuli', 'Morigaon', 'Nagaon', 'Nalbari', 'Sivasagar', 'Sonitpur', 'South Salmara-Mankachar', 'Tinsukia', 'Udalguri', 'West Karbi Anglong'],
  'Bihar': ['Araria', 'Arwal', 'Aurangabad', 'Banka', 'Begusarai', 'Bhagalpur', 'Bhojpur', 'Buxar', 'Darbhanga', 'East Champaran', 'Gaya', 'Gopalganj', 'Jamui', 'Jehanabad', 'Kaimur', 'Katihar', 'Khagaria', 'Kishanganj', 'Lakhisarai', 'Madhepura', 'Madhubani', 'Munger', 'Muzaffarpur', 'Nalanda', 'Nawada', 'Patna', 'Purnia', 'Rohtas', 'Saharsa', 'Samastipur', 'Saran', 'Sheikhpura', 'Sheohar', 'Sitamarhi', 'Siwan', 'Supaul', 'Vaishali', 'West Champaran'],
  'Chhattisgarh': ['Balod', 'Baloda Bazar', 'Balrampur', 'Bastar', 'Bemetara', 'Bijapur', 'Bilaspur', 'Dantewada', 'Dhamtari', 'Durg', 'Gariaband', 'Janjgir-Champa', 'Jashpur', 'Kabirdham', 'Kanker', 'Kondagaon', 'Korba', 'Koriya', 'Mahasamund', 'Mungeli', 'Narayanpur', 'Raigarh', 'Raipur', 'Rajnandgaon', 'Sukma', 'Surajpur', 'Surguja'],
  'Goa': ['North Goa', 'South Goa'],
  'Gujarat': ['Ahmedabad', 'Amreli', 'Anand', 'Aravalli', 'Banaskantha', 'Bharuch', 'Bhavnagar', 'Botad', 'Chhota Udaipur', 'Dahod', 'Dang', 'Devbhoomi Dwarka', 'Gandhinagar', 'Gir Somnath', 'Jamnagar', 'Junagadh', 'Kheda', 'Kutch', 'Mahisagar', 'Mehsana', 'Morbi', 'Narmada', 'Navsari', 'Panchmahal', 'Patan', 'Porbandar', 'Rajkot', 'Sabarkantha', 'Surat', 'Surendranagar', 'Tapi', 'Vadodara', 'Valsad'],
  'Haryana': ['Ambala', 'Bhiwani', 'Charkhi Dadri', 'Faridabad', 'Fatehabad', 'Gurugram', 'Hisar', 'Jhajjar', 'Jind', 'Kaithal', 'Karnal', 'Kurukshetra', 'Mahendragarh', 'Nuh', 'Palwal', 'Panchkula', 'Panipat', 'Rewari', 'Rohtak', 'Sirsa', 'Sonipat', 'Yamunanagar'],
  'Himachal Pradesh': ['Bilaspur', 'Chamba', 'Hamirpur', 'Kangra', 'Kinnaur', 'Kullu', 'Lahaul and Spiti', 'Mandi', 'Shimla', 'Sirmaur', 'Solan', 'Una'],
  'Jharkhand': ['Bokaro', 'Chatra', 'Deoghar', 'Dhanbad', 'Dumka', 'East Singhbhum', 'Garhwa', 'Giridih', 'Godda', 'Gumla', 'Hazaribagh', 'Jamtara', 'Khunti', 'Koderma', 'Latehar', 'Lohardaga', 'Pakur', 'Palamu', 'Ramgarh', 'Ranchi', 'Sahibganj', 'Seraikela Kharsawan', 'Simdega', 'West Singhbhum'],
  'Karnataka': ['Bagalkot', 'Ballari', 'Belagavi', 'Bengaluru Rural', 'Bengaluru Urban', 'Bidar', 'Chamarajanagar', 'Chikkaballapur', 'Chikkamagaluru', 'Chitradurga', 'Dakshina Kannada', 'Davangere', 'Dharwad', 'Gadag', 'Hassan', 'Haveri', 'Kalaburagi', 'Kodagu', 'Kolar', 'Koppal', 'Mandya', 'Mysuru', 'Raichur', 'Ramanagara', 'Shivamogga', 'Tumakuru', 'Udupi', 'Uttara Kannada', 'Vijayapura', 'Yadgir'],
  'Kerala': ['Alappuzha', 'Ernakulam', 'Idukki', 'Kannur', 'Kasaragod', 'Kollam', 'Kottayam', 'Kozhikode', 'Malappuram', 'Palakkad', 'Pathanamthitta', 'Thiruvananthapuram', 'Thrissur', 'Wayanad'],
  'Madhya Pradesh': ['Agar Malwa', 'Alirajpur', 'Anuppur', 'Ashoknagar', 'Balaghat', 'Barwani', 'Betul', 'Bhind', 'Bhopal', 'Burhanpur', 'Chhatarpur', 'Chhindwara', 'Damoh', 'Datia', 'Dewas', 'Dhar', 'Dindori', 'Guna', 'Gwalior', 'Harda', 'Hoshangabad', 'Indore', 'Jabalpur', 'Jhabua', 'Katni', 'Khandwa', 'Khargone', 'Mandla', 'Mandsaur', 'Morena', 'Narsinghpur', 'Neemuch', 'Panna', 'Raisen', 'Rajgarh', 'Ratlam', 'Rewa', 'Sagar', 'Satna', 'Sehore', 'Seoni', 'Shahdol', 'Shajapur', 'Sheopur', 'Shivpuri', 'Sidhi', 'Singrauli', 'Tikamgarh', 'Ujjain', 'Umaria', 'Vidisha'],
  'Maharashtra': ['Ahmednagar', 'Akola', 'Amravati', 'Aurangabad', 'Beed', 'Bhandara', 'Buldhana', 'Chandrapur', 'Dhule', 'Gadchiroli', 'Gondia', 'Hingoli', 'Jalgaon', 'Jalna', 'Kolhapur', 'Latur', 'Mumbai City', 'Mumbai Suburban', 'Nagpur', 'Nanded', 'Nandurbar', 'Nashik', 'Osmanabad', 'Palghar', 'Parbhani', 'Pune', 'Raigad', 'Ratnagiri', 'Sangli', 'Satara', 'Sindhudurg', 'Solapur', 'Thane', 'Wardha', 'Washim', 'Yavatmal'],
  'Manipur': ['Bishnupur', 'Chandel', 'Churachandpur', 'Imphal East', 'Imphal West', 'Jiribam', 'Kakching', 'Kamjong', 'Kangpokpi', 'Noney', 'Pherzawl', 'Senapati', 'Tamenglong', 'Tengnoupal', 'Thoubal', 'Ukhrul'],
  'Meghalaya': ['East Garo Hills', 'East Jaintia Hills', 'East Khasi Hills', 'North Garo Hills', 'Ri Bhoi', 'South Garo Hills', 'South West Garo Hills', 'South West Khasi Hills', 'West Garo Hills', 'West Jaintia Hills', 'West Khasi Hills'],
  'Mizoram': ['Aizawl', 'Champhai', 'Kolasib', 'Lawngtlai', 'Lunglei', 'Mamit', 'Saiha', 'Serchhip'],
  'Nagaland': ['Dimapur', 'Kiphire', 'Kohima', 'Longleng', 'Mokokchung', 'Mon', 'Peren', 'Phek', 'Tuensang', 'Wokha', 'Zunheboto'],
  'Odisha': ['Angul', 'Balangir', 'Balasore', 'Bargarh', 'Bhadrak', 'Boudh', 'Cuttack', 'Deogarh', 'Dhenkanal', 'Gajapati', 'Ganjam', 'Jagatsinghpur', 'Jajpur', 'Jharsuguda', 'Kalahandi', 'Kandhamal', 'Kendrapara', 'Kendujhar', 'Khordha', 'Koraput', 'Malkangiri', 'Mayurbhanj', 'Nabarangpur', 'Nayagarh', 'Nuapada', 'Puri', 'Rayagada', 'Sambalpur', 'Subarnapur', 'Sundargarh'],
  'Punjab': ['Amritsar', 'Barnala', 'Bathinda', 'Faridkot', 'Fatehgarh Sahib', 'Fazilka', 'Ferozepur', 'Gurdaspur', 'Hoshiarpur', 'Jalandhar', 'Kapurthala', 'Ludhiana', 'Mansa', 'Moga', 'Muktsar', 'Nawanshahr', 'Pathankot', 'Patiala', 'Rupnagar', 'Sahibzada Ajit Singh Nagar', 'Sangrur', 'Tarn Taran'],
  'Rajasthan': ['Ajmer', 'Alwar', 'Banswara', 'Baran', 'Barmer', 'Bharatpur', 'Bhilwara', 'Bikaner', 'Bundi', 'Chittorgarh', 'Churu', 'Dausa', 'Dholpur', 'Dungarpur', 'Hanumangarh', 'Jaipur', 'Jaisalmer', 'Jalore', 'Jhalawar', 'Jhunjhunu', 'Jodhpur', 'Karauli', 'Kota', 'Nagaur', 'Pali', 'Pratapgarh', 'Rajsamand', 'Sawai Madhopur', 'Sikar', 'Sirohi', 'Sri Ganganagar', 'Tonk', 'Udaipur'],
  'Sikkim': ['East Sikkim', 'North Sikkim', 'South Sikkim', 'West Sikkim'],
  'Tamil Nadu': ['Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore', 'Dharmapuri', 'Dindigul', 'Erode', 'Kallakurichi', 'Kanchipuram', 'Kanyakumari', 'Karur', 'Krishnagiri', 'Madurai', 'Mayiladuthurai', 'Nagapattinam', 'Namakkal', 'Nilgiris', 'Perambalur', 'Pudukkottai', 'Ramanathapuram', 'Ranipet', 'Salem', 'Sivaganga', 'Tenkasi', 'Thanjavur', 'Theni', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli', 'Tirupathur', 'Tiruppur', 'Tiruvallur', 'Tiruvannamalai', 'Tiruvarur', 'Vellore', 'Viluppuram', 'Virudhunagar'],
  'Telangana': ['Adilabad', 'Bhadradri Kothagudem', 'Hyderabad', 'Jagtial', 'Jangaon', 'Jayashankar Bhupalpally', 'Jogulamba Gadwal', 'Kamareddy', 'Karimnagar', 'Khammam', 'Komaram Bheem', 'Mahabubabad', 'Mahabubnagar', 'Mancherial', 'Medak', 'Medchal', 'Nagarkurnool', 'Nalgonda', 'Nirmal', 'Nizamabad', 'Peddapalli', 'Rajanna Sircilla', 'Ranga Reddy', 'Sangareddy', 'Siddipet', 'Suryapet', 'Vikarabad', 'Wanaparthy', 'Warangal Rural', 'Warangal Urban', 'Yadadri Bhuvanagiri'],
  'Tripura': ['Dhalai', 'Gomati', 'Khowai', 'North Tripura', 'Sepahijala', 'South Tripura', 'Unakoti', 'West Tripura'],
  'Uttar Pradesh': ['Agra', 'Aligarh', 'Ambedkar Nagar', 'Amethi', 'Amroha', 'Auraiya', 'Ayodhya', 'Azamgarh', 'Baghpat', 'Bahraich', 'Ballia', 'Balrampur', 'Banda', 'Barabanki', 'Bareilly', 'Basti', 'Bhadohi', 'Bijnor', 'Budaun', 'Bulandshahr', 'Chandauli', 'Chitrakoot', 'Deoria', 'Etah', 'Etawah', 'Farrukhabad', 'Fatehpur', 'Firozabad', 'Gautam Buddha Nagar', 'Ghaziabad', 'Ghazipur', 'Gonda', 'Gorakhpur', 'Hamirpur', 'Hapur', 'Hardoi', 'Hathras', 'Jalaun', 'Jaunpur', 'Jhansi', 'Kannauj', 'Kanpur Dehat', 'Kanpur Nagar', 'Kasganj', 'Kaushambi', 'Kheri', 'Kushinagar', 'Lalitpur', 'Lucknow', 'Maharajganj', 'Mahoba', 'Mainpuri', 'Mathura', 'Mau', 'Meerut', 'Mirzapur', 'Moradabad', 'Muzaffarnagar', 'Pilibhit', 'Pratapgarh', 'Prayagraj', 'Raebareli', 'Rampur', 'Saharanpur', 'Sambhal', 'Sant Kabir Nagar', 'Shahjahanpur', 'Shamli', 'Shravasti', 'Siddharthnagar', 'Sitapur', 'Sonbhadra', 'Sultanpur', 'Unnao', 'Varanasi'],
  'Uttarakhand': ['Almora', 'Bageshwar', 'Chamoli', 'Champawat', 'Dehradun', 'Haridwar', 'Nainital', 'Pauri Garhwal', 'Pithoragarh', 'Rudraprayag', 'Tehri Garhwal', 'Udham Singh Nagar', 'Uttarkashi'],
  'West Bengal': ['Alipurduar', 'Bankura', 'Birbhum', 'Cooch Behar', 'Dakshin Dinajpur', 'Darjeeling', 'Hooghly', 'Howrah', 'Jalpaiguri', 'Jhargram', 'Kalimpong', 'Kolkata', 'Malda', 'Murshidabad', 'Nadia', 'North 24 Parganas', 'Paschim Bardhaman', 'Paschim Medinipur', 'Purba Bardhaman', 'Purba Medinipur', 'Purulia', 'South 24 Parganas', 'Uttar Dinajpur'],
  'Andaman and Nicobar Islands': ['Nicobar', 'North and Middle Andaman', 'South Andaman'],
  'Chandigarh': ['Chandigarh'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Dadra and Nagar Haveli', 'Daman', 'Diu'],
  'Delhi': ['Central Delhi', 'East Delhi', 'New Delhi', 'North Delhi', 'North East Delhi', 'North West Delhi', 'Shahdara', 'South Delhi', 'South East Delhi', 'South West Delhi', 'West Delhi'],
  'Jammu and Kashmir': ['Anantnag', 'Bandipora', 'Baramulla', 'Budgam', 'Doda', 'Ganderbal', 'Jammu', 'Kathua', 'Kishtwar', 'Kulgam', 'Kupwara', 'Poonch', 'Pulwama', 'Rajouri', 'Ramban', 'Reasi', 'Samba', 'Shopian', 'Srinagar', 'Udhampur'],
  'Ladakh': ['Kargil', 'Leh'],
  'Lakshadweep': ['Lakshadweep'],
  'Puducherry': ['Karaikal', 'Mahe', 'Puducherry', 'Yanam'],
};

export const INDIAN_CROP_PRESETS: CropCategoryGroup[] = [
  {
    category: 'Cereals',
    crops: ['Wheat', 'Paddy (Common)', 'Maize', 'Bajra', 'Jowar (Hybrid)', 'Ragi', 'Barley'],
  },
  {
    category: 'Pulses',
    crops: ['Gram (Chana)', 'Arhar / Tur', 'Moong', 'Urad', 'Lentil (Masur)'],
  },
  {
    category: 'Oilseeds & Cash Crops',
    crops: ['Soybean (Yellow)', 'Rapeseed & Mustard', 'Groundnut', 'Cotton (Long Staple)', 'Sunflower Seed', 'Sugarcane'],
  },
  {
    category: 'Vegetables & Spices',
    crops: ['Onion', 'Potato', 'Tomato', 'Garlic', 'Ginger', 'Turmeric', 'Red Chilli', 'Cumin (Jeera)'],
  },
  {
    category: 'Fruits',
    crops: ['Banana', 'Pomegranate', 'Grapes', 'Orange (Santra)', 'Apple', 'Mango', 'Watermelon', 'Papaya'],
  },
];

// Comprehensive Indian agricultural crop dictionary mapping local/regional words
// (Hindi/Hinglish, Marathi, Gujarati, Punjabi, Telugu, Tamil, Kannada, Malayalam, Bengali)
// written in English script to standard APMC English commodity names.
export const INDIAN_CROP_DIRECTORY: CropDictionaryEntry[] = [
  // Cereals & Millets
  { canonical: 'Wheat', category: 'Cereals', localNames: ['Gehu', 'Gehun', 'Kanak', 'Gahu', 'Godhumai', 'Godhi', 'Godhuma', 'Gom'] },
  { canonical: 'Paddy (Common)', category: 'Cereals', localNames: ['Dhan', 'Dhaan', 'Rice', 'Chawal', 'Bhat', 'Tanduul', 'Nel', 'Arisi', 'Vadlu', 'Biyyam', 'Akki', 'Bhatta'] },
  { canonical: 'Paddy (Grade A)', category: 'Cereals', localNames: ['Basmati', 'Basmati Dhan', 'Sharbati Dhan', 'Sona Masoori', 'Grade A Paddy'] },
  { canonical: 'Maize', category: 'Cereals', localNames: ['Makka', 'Makai', 'Bhutta', 'Corn', 'Mokka Jonna', 'Makkacholam', 'Mekke Jola'] },
  { canonical: 'Bajra', category: 'Cereals', localNames: ['Bajri', 'Pearl Millet', 'Sajje', 'Sajjalu', 'Kambu'] },
  { canonical: 'Jowar (Hybrid)', category: 'Cereals', localNames: ['Jowar', 'Jwari', 'Sorghum', 'Jola', 'Jonnalu', 'Cholam'] },
  { canonical: 'Ragi', category: 'Cereals', localNames: ['Nachni', 'Nagli', 'Finger Millet', 'Madua', 'Kezhvaragu', 'Mandua'] },
  { canonical: 'Barley', category: 'Cereals', localNames: ['Jau', 'Jav', 'Satu'] },

  // Pulses
  { canonical: 'Gram (Chana)', category: 'Pulses', localNames: ['Chana', 'Channa', 'Harbhara', 'Chhole', 'Chole', 'Chickpea', 'Bengal Gram', 'Kadale', 'Senagalu', 'Kadalai', 'Kabuli Chana'] },
  { canonical: 'Arhar / Tur', category: 'Pulses', localNames: ['Tur', 'Toor', 'Arhar', 'Tuver', 'Tuvar', 'Toor Dal', 'Kandulu', 'Thuvarai', 'Togari', 'Pigeon Pea', 'Red Gram'] },
  { canonical: 'Moong', category: 'Pulses', localNames: ['Mung', 'Mug', 'Green Gram', 'Moong Dal', 'Pesalu', 'Pachai Payaru', 'Hesaru'] },
  { canonical: 'Urad', category: 'Pulses', localNames: ['Udad', 'Udid', 'Black Gram', 'Urad Dal', 'Minumulu', 'Ulundhu', 'Uddina'] },
  { canonical: 'Lentil (Masur)', category: 'Pulses', localNames: ['Masur', 'Masoor', 'Masoor Dal', 'Red Lentil', 'Mysore Dal'] },
  { canonical: 'Kidney Beans (Rajma)', category: 'Pulses', localNames: ['Rajma', 'Rajmah', 'Chitra Rajma'] },
  { canonical: 'Moth Bean', category: 'Pulses', localNames: ['Moth', 'Matki', 'Turkish Gram'] },
  { canonical: 'Cowpea (Lobia)', category: 'Pulses', localNames: ['Lobia', 'Chawli', 'Chavali', 'Alasande', 'Karamani'] },

  // Oilseeds & Cash Crops
  { canonical: 'Soybean (Yellow)', category: 'Oilseeds & Cash Crops', localNames: ['Soya', 'Soyabean', 'Soybean', 'Bhatmas'] },
  { canonical: 'Rapeseed & Mustard', category: 'Oilseeds & Cash Crops', localNames: ['Sarson', 'Sarso', 'Mustard', 'Rai', 'Raai', 'Mohri', 'Kadugu', 'Aavalu', 'Saasive', 'Toria'] },
  { canonical: 'Groundnut', category: 'Oilseeds & Cash Crops', localNames: ['Moongfali', 'Mungfali', 'Peanut', 'Singdana', 'Shengdana', 'Shenga', 'Verkadalai', 'Verusenaga', 'Kadalekayi'] },
  { canonical: 'Cotton (Long Staple)', category: 'Oilseeds & Cash Crops', localNames: ['Kapas', 'Kapaas', 'Cotton', 'Narma', 'Rui', 'Patti', 'Paruthi', 'Hatti'] },
  { canonical: 'Sunflower Seed', category: 'Oilseeds & Cash Crops', localNames: ['Surajmukhi', 'Suryaphool', 'Sunflower'] },
  { canonical: 'Sesamum', category: 'Oilseeds & Cash Crops', localNames: ['Til', 'Till', 'Sesame', 'Ellu', 'Nuvvulu'] },
  { canonical: 'Sugarcane', category: 'Oilseeds & Cash Crops', localNames: ['Ganna', 'Oos', 'Us', 'Sherdi', 'Karumbu', 'Cheruku', 'Kabbu', 'Kamad'] },
  { canonical: 'Castor Seed', category: 'Oilseeds & Cash Crops', localNames: ['Arandi', 'Eranda', 'Divela', 'Amudam', 'Haralu', 'Castor'] },
  { canonical: 'Safflower', category: 'Oilseeds & Cash Crops', localNames: ['Kusum', 'Kardi', 'Karadai'] },
  { canonical: 'Nigerseed', category: 'Oilseeds & Cash Crops', localNames: ['Ramtil', 'Karale', 'Khurasani'] },
  { canonical: 'Jaggery (Gur)', category: 'Oilseeds & Cash Crops', localNames: ['Gur', 'Gud', 'Gul', 'Bellam', 'Vellam', 'Bella'] },
  { canonical: 'Coconut', category: 'Oilseeds & Cash Crops', localNames: ['Nariyal', 'Naral', 'Thengai', 'Kobbari', 'Tengu', 'Copra', 'Khopra'] },
  { canonical: 'Arecanut (Supari)', category: 'Oilseeds & Cash Crops', localNames: ['Supari', 'Adike', 'Pakku', 'Vakka', 'Betel Nut'] },
  { canonical: 'Cashew', category: 'Oilseeds & Cash Crops', localNames: ['Kaju', 'Kajoo', 'Jeedipappu', 'Mundhiri', 'Gerubeeja'] },
  { canonical: 'Raw Jute', category: 'Oilseeds & Cash Crops', localNames: ['Jute', 'Pat', 'Paat', 'Sonali'] },

  // Vegetables
  { canonical: 'Onion', category: 'Vegetables & Spices', localNames: ['Pyaaz', 'Pyaz', 'Kanda', 'Dungri', 'Ullipaya', 'Vengayam', 'Eerulli', 'Savala', 'Piyaj'] },
  { canonical: 'Potato', category: 'Vegetables & Spices', localNames: ['Aloo', 'Alu', 'Batata', 'Urulaikizhangu', 'Bangaladumpa', 'Aalugadde'] },
  { canonical: 'Tomato', category: 'Vegetables & Spices', localNames: ['Tamatar', 'Tamata', 'Thakkali', 'Tameta'] },
  { canonical: 'Okra (Bhindi)', category: 'Vegetables & Spices', localNames: ['Bhindi', 'Bhendi', 'Lady Finger', 'Ladyfinger', 'Bendakaya', 'Vendakkai', 'Bendekayi'] },
  { canonical: 'Brinjal (Baingan)', category: 'Vegetables & Spices', localNames: ['Baingan', 'Baigan', 'Vangi', 'Ringan', 'Vankaya', 'Kathirikai', 'Badanekayi', 'Eggplant', 'Begun'] },
  { canonical: 'Cauliflower', category: 'Vegetables & Spices', localNames: ['Gobhi', 'Phool Gobhi', 'Fulgobhi', 'Gobi', 'Flower'] },
  { canonical: 'Cabbage', category: 'Vegetables & Spices', localNames: ['Patta Gobhi', 'Band Gobhi', 'Kobi', 'Muttaikose', 'Elekosu'] },
  { canonical: 'Green Peas', category: 'Vegetables & Spices', localNames: ['Matar', 'Mutter', 'Hara Matar', 'Vatana', 'Watana', 'Pattani', 'Batani'] },
  { canonical: 'Bottle Gourd', category: 'Vegetables & Spices', localNames: ['Lauki', 'Ghiya', 'Dudhi', 'Sorakaya', 'Suraikkai', 'Sorekayi'] },
  { canonical: 'Bitter Gourd', category: 'Vegetables & Spices', localNames: ['Karela', 'Karle', 'Kakarakaya', 'Pavakkai', 'Hagalakayi'] },
  { canonical: 'Ridge Gourd', category: 'Vegetables & Spices', localNames: ['Turai', 'Torai', 'Dodka', 'Beerakaya', 'Peerkangai', 'Heerekayi'] },
  { canonical: 'Pumpkin', category: 'Vegetables & Spices', localNames: ['Kaddu', 'Bhopla', 'Kumbalakayi', 'Gummadikaya', 'Poosanikai'] },
  { canonical: 'Cucumber', category: 'Vegetables & Spices', localNames: ['Kheera', 'Khira', 'Kakdi', 'Dosakaya', 'Vellarikkai', 'Southekayi'] },
  { canonical: 'Capsicum', category: 'Vegetables & Spices', localNames: ['Shimla Mirch', 'Dhobli Mirchi', 'Kudaimilagai', 'Bell Pepper'] },
  { canonical: 'Carrot', category: 'Vegetables & Spices', localNames: ['Gajar', 'Gajjar'] },
  { canonical: 'Radish', category: 'Vegetables & Spices', localNames: ['Mooli', 'Muli', 'Mula', 'Mullangi'] },
  { canonical: 'Beetroot', category: 'Vegetables & Spices', localNames: ['Chukandar', 'Beet'] },
  { canonical: 'Spinach', category: 'Vegetables & Spices', localNames: ['Palak', 'Palakura', 'Pasalai'] },
  { canonical: 'Drumstick', category: 'Vegetables & Spices', localNames: ['Sahjan', 'Shevga', 'Munagakaya', 'Murungakkai', 'Nuggekayi', 'Moringa'] },
  { canonical: 'Sweet Potato', category: 'Vegetables & Spices', localNames: ['Shakarkand', 'Shakarkandi', 'Ratalu', 'Ratale', 'Chilakada Dumpa', 'Genasu'] },
  { canonical: 'Pointed Gourd', category: 'Vegetables & Spices', localNames: ['Parwal', 'Parval', 'Potol'] },
  { canonical: 'Cluster Beans', category: 'Vegetables & Spices', localNames: ['Gawar', 'Guar', 'Gavar', 'Goruchikkudu', 'Kothavarangai'] },
  { canonical: 'French Beans', category: 'Vegetables & Spices', localNames: ['Farasbi', 'Beans', 'Sem'] },
  { canonical: 'Green Chilli', category: 'Vegetables & Spices', localNames: ['Hari Mirch', 'Hirvi Mirchi', 'Pachai Milagai', 'Pachi Mirchi', 'Hasiru Menasinakayi'] },

  // Spices
  { canonical: 'Garlic', category: 'Vegetables & Spices', localNames: ['Lahsun', 'Lasun', 'Lehsun', 'Vellulli', 'Poondu', 'Bellulli', 'Rashun'] },
  { canonical: 'Ginger', category: 'Vegetables & Spices', localNames: ['Adrak', 'Ale', 'Aale', 'Allam', 'Inji', 'Shunti', 'Ada'] },
  { canonical: 'Turmeric', category: 'Vegetables & Spices', localNames: ['Haldi', 'Halad', 'Pasupu', 'Manjal', 'Arishina', 'Holud'] },
  { canonical: 'Red Chilli', category: 'Vegetables & Spices', localNames: ['Mirchi', 'Lal Mirch', 'Mirch', 'Mirapakaya', 'Milagai', 'Menasinakayi', 'Marcha', 'Lonka', 'Byadgi', 'Guntur Chilli'] },
  { canonical: 'Cumin (Jeera)', category: 'Vegetables & Spices', localNames: ['Jeera', 'Jira', 'Zeera', 'Jeerakam', 'Jeelakarra', 'Jeerige'] },
  { canonical: 'Coriander', category: 'Vegetables & Spices', localNames: ['Dhaniya', 'Dhania', 'Kothimbir', 'Kothamalli', 'Kottimeera', 'Kothambari'] },
  { canonical: 'Fenugreek (Methi)', category: 'Vegetables & Spices', localNames: ['Methi', 'Menthulu', 'Vendhayam', 'Menthya'] },
  { canonical: 'Black Pepper', category: 'Vegetables & Spices', localNames: ['Kali Mirch', 'Kalimiri', 'Miriyalu', 'Milagu', 'Karimenasu', 'Pepper'] },
  { canonical: 'Cardamom', category: 'Vegetables & Spices', localNames: ['Elaichi', 'Ilaychi', 'Velchi', 'Yelakkai', 'Elakulu', 'Elakki'] },
  { canonical: 'Clove', category: 'Vegetables & Spices', localNames: ['Laung', 'Lavang', 'Krambu', 'Lavanga'] },
  { canonical: 'Fennel (Saunf)', category: 'Vegetables & Spices', localNames: ['Saunf', 'Variyali', 'Sombu', 'Sopu'] },
  { canonical: 'Ajwain', category: 'Vegetables & Spices', localNames: ['Ajmo', 'Owa', 'Omam', 'Vamu', 'Carom Seed'] },
  { canonical: 'Tamarind', category: 'Vegetables & Spices', localNames: ['Imli', 'Chinch', 'Chintapandu', 'Puli', 'Hunase'] },

  // Fruits
  { canonical: 'Mango', category: 'Fruits', localNames: ['Aam', 'Amba', 'Keri', 'Kairi', 'Alphonso', 'Hapus', 'Kesar', 'Dasheri', 'Langra', 'Mamidi', 'Mambazham', 'Mavu'] },
  { canonical: 'Banana', category: 'Fruits', localNames: ['Kela', 'Kele', 'Vazhaipazham', 'Arati', 'Balehannu', 'Kola'] },
  { canonical: 'Grapes', category: 'Fruits', localNames: ['Angoor', 'Angur', 'Draksha', 'Drakshe', 'Thiratchai'] },
  { canonical: 'Pomegranate', category: 'Fruits', localNames: ['Anar', 'Anaar', 'Dalimb', 'Danimma', 'Madhulai', 'Dalimbe'] },
  { canonical: 'Orange (Santra)', category: 'Fruits', localNames: ['Santra', 'Santre', 'Kinnow', 'Narangi', 'Nagpur Orange', 'Kamala', 'Kittale'] },
  { canonical: 'Sweet Lime (Mosambi)', category: 'Fruits', localNames: ['Mosambi', 'Musambi', 'Sathukudi', 'Bathayi'] },
  { canonical: 'Lemon', category: 'Fruits', localNames: ['Nimbu', 'Nibu', 'Limbu', 'Elumichai', 'Nimmakaya', 'Nimbe'] },
  { canonical: 'Watermelon', category: 'Fruits', localNames: ['Tarbooz', 'Tarbuj', 'Kalingad', 'Puchakaya', 'Tharpoosani', 'Kallangadi'] },
  { canonical: 'Muskmelon', category: 'Fruits', localNames: ['Kharbooza', 'Kharbuja', 'Kharbuj', 'Karbuja'] },
  { canonical: 'Apple', category: 'Fruits', localNames: ['Seb', 'Safarchand', 'Sufferchand'] },
  { canonical: 'Guava', category: 'Fruits', localNames: ['Amrood', 'Amrud', 'Peru', 'Jamfal', 'Jama', 'Koyya', 'Seebe'] },
  { canonical: 'Papaya', category: 'Fruits', localNames: ['Papita', 'Papeeta', 'Papai', 'Boppai', 'Pappali', 'Parangi'] },
  { canonical: 'Sapota (Chiku)', category: 'Fruits', localNames: ['Chiku', 'Chikoo', 'Sapodilla'] },
  { canonical: 'Custard Apple', category: 'Fruits', localNames: ['Sitaphal', 'Sitafal', 'Sharifa', 'Seethaphal', 'Aata'] },
  { canonical: 'Jackfruit', category: 'Fruits', localNames: ['Kathal', 'Fanas', 'Phanas', 'Panasa', 'Palapazham', 'Halasu'] },
  { canonical: 'Litchi', category: 'Fruits', localNames: ['Lychee', 'Lichi', 'Shahi Litchi'] },
  { canonical: 'Jamun', category: 'Fruits', localNames: ['Jambul', 'Neredu', 'Naval', 'Nerale', 'Java Plum'] },
  { canonical: 'Strawberry', category: 'Fruits', localNames: ['Strawberries'] },
];

export interface CropSuggestionMatch {
  entry: CropDictionaryEntry;
  matchedAlias?: string;
}

export function searchIndianCrops(query: string, limit = 8): CropSuggestionMatch[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const exactMatches: CropSuggestionMatch[] = [];
  const prefixMatches: CropSuggestionMatch[] = [];
  const partialMatches: CropSuggestionMatch[] = [];

  for (const entry of INDIAN_CROP_DIRECTORY) {
    const canonLower = entry.canonical.toLowerCase();
    const exactLocal = entry.localNames.find((n) => n.toLowerCase() === q);
    if (canonLower === q || exactLocal) {
      exactMatches.push({ entry, matchedAlias: exactLocal });
      continue;
    }

    const prefixLocal = entry.localNames.find((n) => n.toLowerCase().startsWith(q));
    if (canonLower.startsWith(q) || prefixLocal) {
      prefixMatches.push({ entry, matchedAlias: prefixLocal });
      continue;
    }

    const partialLocal = entry.localNames.find((n) => n.toLowerCase().includes(q));
    if (canonLower.includes(q) || partialLocal) {
      partialMatches.push({ entry, matchedAlias: partialLocal });
    }
  }

  return [...exactMatches, ...prefixMatches, ...partialMatches].slice(0, limit);
}

export function resolveIndianCropName(rawInput: string): {
  canonical: string;
  matchedLocal?: string;
  entry?: CropDictionaryEntry;
} {
  const trimmed = rawInput.trim();
  const q = trimmed.toLowerCase();
  if (!q) return { canonical: '' };

  for (const entry of INDIAN_CROP_DIRECTORY) {
    if (entry.canonical.toLowerCase() === q) {
      return { canonical: entry.canonical, entry };
    }
    const exactLocal = entry.localNames.find((n) => n.toLowerCase() === q);
    if (exactLocal) {
      return { canonical: entry.canonical, matchedLocal: exactLocal, entry };
    }
  }

  return { canonical: trimmed };
}

// Official CACP / CCEA Government of India Minimum Support Prices (Rs. per Quintal)
// Kharif Marketing Season (KMS) 2026-27 & Rabi Marketing Season (RMS) 2026-27 / 2027-28
export const OFFICIAL_MSP_DATA: MspRecord[] = [
  // Kharif Crops (KMS 2026-27 vs 2025-26)
  { id: 'paddy-common', crop: 'Paddy (Common)', aliases: ['paddy', 'rice', 'dhan', 'dhaan', 'chawal', 'bhat', 'tanduul', 'nel', 'arisi', 'vadlu', 'biyyam', 'akki', 'bhatta', 'paddy common'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 2441, mspPrevious: 2369, yoyIncrease: 72, unit: 'Quintal' },
  { id: 'paddy-grade-a', crop: 'Paddy (Grade A)', aliases: ['paddy grade a', 'basmati', 'basmati paddy', 'grade a paddy', 'sona masoori'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 2461, mspPrevious: 2389, yoyIncrease: 72, unit: 'Quintal' },
  { id: 'jowar-hybrid', crop: 'Jowar (Hybrid)', aliases: ['jowar', 'jwari', 'sorghum', 'jola', 'jonnalu', 'cholam', 'jowar hybrid'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 4023, mspPrevious: 3699, yoyIncrease: 324, unit: 'Quintal' },
  { id: 'jowar-maldandi', crop: 'Jowar (Maldandi)', aliases: ['maldandi jowar', 'jowar maldandi'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 4073, mspPrevious: 3749, yoyIncrease: 324, unit: 'Quintal' },
  { id: 'bajra', crop: 'Bajra', aliases: ['bajra', 'bajri', 'pearl millet', 'sajje', 'sajjalu', 'kambu'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 2900, mspPrevious: 2775, yoyIncrease: 125, unit: 'Quintal' },
  { id: 'ragi', crop: 'Ragi', aliases: ['ragi', 'finger millet', 'nachni', 'nagli', 'madua', 'kezhvaragu'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 5205, mspPrevious: 4886, yoyIncrease: 319, unit: 'Quintal' },
  { id: 'maize', crop: 'Maize', aliases: ['maize', 'corn', 'makka', 'makai', 'bhutta', 'mokka jonna', 'makkacholam', 'mekke jola'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 2410, mspPrevious: 2400, yoyIncrease: 10, unit: 'Quintal' },
  { id: 'tur-arhar', crop: 'Arhar / Tur', aliases: ['tur', 'arhar', 'toor', 'tuver', 'tuvar', 'kandulu', 'thuvarai', 'togari', 'pigeon pea', 'red gram'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 8450, mspPrevious: 8000, yoyIncrease: 450, unit: 'Quintal' },
  { id: 'moong', crop: 'Moong', aliases: ['moong', 'mung', 'mug', 'pesalu', 'pachai payaru', 'hesaru', 'green gram'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 8780, mspPrevious: 8768, yoyIncrease: 12, unit: 'Quintal' },
  { id: 'urad', crop: 'Urad', aliases: ['urad', 'udad', 'udid', 'minumulu', 'ulundhu', 'uddina', 'black gram'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 8200, mspPrevious: 7800, yoyIncrease: 400, unit: 'Quintal' },
  { id: 'groundnut', crop: 'Groundnut', aliases: ['groundnut', 'peanut', 'moongfali', 'mungfali', 'singdana', 'shengdana', 'shenga', 'verkadalai', 'verusenaga', 'kadalekayi'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 7517, mspPrevious: 7263, yoyIncrease: 254, unit: 'Quintal' },
  { id: 'sunflower', crop: 'Sunflower Seed', aliases: ['sunflower', 'sunflower seed', 'surajmukhi', 'suryaphool'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 8343, mspPrevious: 7721, yoyIncrease: 622, unit: 'Quintal' },
  { id: 'soybean', crop: 'Soybean (Yellow)', aliases: ['soybean', 'soya', 'soyabean', 'soybean yellow', 'bhatmas'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 5708, mspPrevious: 5328, yoyIncrease: 380, unit: 'Quintal' },
  { id: 'sesamum', crop: 'Sesamum', aliases: ['sesamum', 'sesame', 'til', 'till', 'ellu', 'nuvvulu'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 10346, mspPrevious: 9846, yoyIncrease: 500, unit: 'Quintal' },
  { id: 'nigerseed', crop: 'Nigerseed', aliases: ['nigerseed', 'niger seed', 'ramtil', 'karale'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 10052, mspPrevious: 9537, yoyIncrease: 515, unit: 'Quintal' },
  { id: 'cotton-medium', crop: 'Cotton (Medium Staple)', aliases: ['cotton medium', 'kapas medium'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 8267, mspPrevious: 7710, yoyIncrease: 557, unit: 'Quintal' },
  { id: 'cotton-long', crop: 'Cotton (Long Staple)', aliases: ['cotton', 'kapas', 'kapaas', 'narma', 'rui', 'patti', 'paruthi', 'hatti', 'cotton long', 'cotton long staple'], season: 'Kharif', marketingSeason: 'KMS 2026-27', mspCurrent: 8717, mspPrevious: 8110, yoyIncrease: 607, unit: 'Quintal' },

  // Rabi Crops (RMS 2027-28 vs RMS 2026-27)
  { id: 'wheat', crop: 'Wheat', aliases: ['wheat', 'gehu', 'gehun', 'kanak', 'gahu', 'godhumai', 'godhi', 'godhuma', 'gom'], season: 'Rabi', marketingSeason: 'RMS 2027-28', mspCurrent: 2610, mspPrevious: 2585, yoyIncrease: 25, unit: 'Quintal' },
  { id: 'barley', crop: 'Barley', aliases: ['barley', 'jau', 'jav'], season: 'Rabi', marketingSeason: 'RMS 2027-28', mspCurrent: 2286, mspPrevious: 2150, yoyIncrease: 136, unit: 'Quintal' },
  { id: 'gram-chana', crop: 'Gram (Chana)', aliases: ['gram', 'chana', 'channa', 'harbhara', 'chhole', 'chole', 'kadale', 'senagalu', 'kadalai', 'chickpea', 'bengal gram'], season: 'Rabi', marketingSeason: 'RMS 2027-28', mspCurrent: 5958, mspPrevious: 5875, yoyIncrease: 83, unit: 'Quintal' },
  { id: 'lentil-masur', crop: 'Lentil (Masur)', aliases: ['lentil', 'masur', 'masoor', 'mysore dal'], season: 'Rabi', marketingSeason: 'RMS 2027-28', mspCurrent: 7390, mspPrevious: 7000, yoyIncrease: 390, unit: 'Quintal' },
  { id: 'mustard', crop: 'Rapeseed & Mustard', aliases: ['mustard', 'rapeseed', 'sarson', 'sarso', 'rai', 'raai', 'mohri', 'kadugu', 'aavalu', 'saasive', 'rapeseed & mustard'], season: 'Rabi', marketingSeason: 'Rabi', mspCurrent: 6613, mspPrevious: 6200, yoyIncrease: 413, unit: 'Quintal' },
  { id: 'toria', crop: 'Toria', aliases: ['toria', 'toriya', 'lahi', 'maghi sarson'], season: 'Rabi', marketingSeason: 'Rabi', mspCurrent: 6613, mspPrevious: 6200, yoyIncrease: 413, unit: 'Quintal' },
  { id: 'safflower', crop: 'Safflower', aliases: ['safflower', 'kusum', 'kardi', 'karadai'], season: 'Rabi', marketingSeason: 'Rabi', mspCurrent: 7215, mspPrevious: 6540, yoyIncrease: 675, unit: 'Quintal' },

  // Annual / Commercial Mandated Crops (MSP & Sugarcane FRP)
  { id: 'sugarcane-frp', crop: 'Sugarcane (FRP)', aliases: ['sugarcane', 'ganna', 'oos', 'us', 'sherdi', 'karumbu', 'cheruku', 'kabbu', 'kamad', 'sugarcane frp'], season: 'Annual', marketingSeason: 'Annual', priceType: 'FRP', mspCurrent: 365, mspPrevious: 355, yoyIncrease: 10, unit: 'Quintal' },
  { id: 'raw-jute', crop: 'Raw Jute (TD-3)', aliases: ['jute', 'raw jute', 'pat', 'paat', 'sonali', 'td-3'], season: 'Annual', marketingSeason: 'Annual', mspCurrent: 5925, mspPrevious: 5650, yoyIncrease: 275, unit: 'Quintal' },
  { id: 'copra-milling', crop: 'Copra (Milling)', aliases: ['copra', 'milling copra', 'khopra', 'dry coconut', 'nariyal', 'kobbari'], season: 'Annual', marketingSeason: 'Annual', mspCurrent: 12428, mspPrevious: 12027, yoyIncrease: 401, unit: 'Quintal' },
  { id: 'copra-ball', crop: 'Copra (Ball / Edible)', aliases: ['ball copra', 'edible copra', 'gola copra'], season: 'Annual', marketingSeason: 'Annual', mspCurrent: 12917, mspPrevious: 12500, yoyIncrease: 417, unit: 'Quintal' },
];

export function findMspForCrop(cropName: string): MspRecord | null {
  const normalized = cropName.trim().toLowerCase();
  if (!normalized) return null;

  const resolved = resolveIndianCropName(cropName).canonical.toLowerCase();
  const candidates = resolved && resolved !== normalized ? [normalized, resolved] : [normalized];

  // Exact crop name or exact alias match first
  for (const cand of candidates) {
    const exact = OFFICIAL_MSP_DATA.find(
      (item) =>
        item.crop.toLowerCase() === cand ||
        item.aliases.some((alias) => alias === cand),
    );
    if (exact) return exact;
  }

  // Partial containment match
  for (const cand of candidates) {
    const partial = OFFICIAL_MSP_DATA.find(
      (item) =>
        item.crop.toLowerCase().includes(cand) ||
        cand.includes(item.crop.toLowerCase()) ||
        item.aliases.some((alias) => cand.includes(alias) || alias.includes(cand)),
    );
    if (partial) return partial;
  }

  return null;
}

export function parseINRNumber(value: string | number | undefined): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/,/g, '').match(/-?\d+(\.\d+)?/);
  if (!cleaned) return null;
  const parsed = Number(cleaned[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatINR(amount: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits,
  }).format(amount);
}

export function convertToPerQuintal(price: number, unit: 'Quintal' | 'Kg' | 'Ton'): number {
  if (unit === 'Kg') return price * 100;
  if (unit === 'Ton') return price / 10;
  return price;
}