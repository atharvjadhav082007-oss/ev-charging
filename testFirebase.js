import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, addDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDkOpPayd1Y_YLgQWFrabOtWT6X2eFuzOk",
  authDomain: "charge-go-72fb3.firebaseapp.com",
  projectId: "charge-go-72fb3",
  storageBucket: "charge-go-72fb3.firebasestorage.app",
  messagingSenderId: "368016260009",
  appId: "1:368016260009:web:20ff4a09b7d7906df5a2b8",
  measurementId: "G-ZKLSK5FQJE"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function testFirebase() {
  console.log("Testing Firebase connection...");
  try {
    const bookingsRef = collection(db, 'bookings');
    console.log("Fetching bookings...");
    const snapshot = await getDocs(bookingsRef);
    console.log(`Found ${snapshot.docs.length} bookings in Firestore.`);
    
    snapshot.docs.forEach(doc => {
      console.log(`- ${doc.id}:`, doc.data());
    });
    
    console.log("Firebase works perfectly.");
    process.exit(0);
  } catch (error) {
    console.error("Firebase Error:", error);
    process.exit(1);
  }
}

testFirebase();
