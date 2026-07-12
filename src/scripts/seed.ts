import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import Food from "../models/Food.js";
import Coupon from "../models/Coupon.js";

const coupons = [
  { code: "SAVE25", discountPercentage: 25, isActive: true, maxUsage: 100 },
  { code: "SAVE50", discountPercentage: 50, isActive: true, maxUsage: 100 },
  { code: "SAVE75", discountPercentage: 75, isActive: true, maxUsage: 100 },
  { code: "FREE100", discountPercentage: 100, isActive: true, maxUsage: 100 },
];

const foods = [
  // Animal Protein
  {
    nameAr: "صدور دجاج",
    nameEn: "Chicken Breast",
    category: "animal_protein",
    image:
      "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?q=80&w=400&h=400&auto=format&fit=crop",
    price: 45,
    descriptionAr: "صدور دجاج طازجة مشوية، غنية بالبروتين وقليلة الدهون، مثالية لبناء العضلات.",
    descriptionEn: "Fresh grilled chicken breast, high in protein and low in fat, perfect for muscle building.",
  },
  {
    nameAr: "سلمون",
    nameEn: "Salmon",
    category: "animal_protein",
    image:
      "https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=400&h=400&auto=format&fit=crop",
    price: 85,
    descriptionAr: "سلمون طازج غني بأوميجا 3 والدهون الصحية، يدعم صحة القلب والعقل.",
    descriptionEn: "Fresh salmon rich in Omega-3 and healthy fats, supports heart and brain health.",
  },
  {
    nameAr: "فيليه لحم بقر",
    nameEn: "Beef Fillet",
    category: "animal_protein",
    image:
      "https://images.unsplash.com/photo-1546241072-48010ad2862c?q=80&w=400&h=400&auto=format&fit=crop",
    price: 95,
    descriptionAr: "قطع لحم بقري فاخرة وقليلة الدهون، توفر الحديد والزنك الضروري للجسم.",
    descriptionEn: "Premium lean beef cuts, providing essential iron and zinc for the body.",
  },
  {
    nameAr: "بيض",
    nameEn: "Eggs",
    category: "animal_protein",
    image:
      "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?q=80&w=400&h=400&auto=format&fit=crop",
    price: 5,
    descriptionAr: "مصدر كامل للبروتين، يحتوي على جميع الأحماض الأمينية الأساسية.",
    descriptionEn: "A complete protein source, containing all essential amino acids.",
  },

  // Plant Protein
  {
    nameAr: "عدس",
    nameEn: "Lentils",
    category: "plant_protein",
    image:
      "https://images.unsplash.com/photo-1515942400420-2b98fed1f515?q=80&w=400&h=400&auto=format&fit=crop",
    price: 15,
    descriptionAr: "بديل نباتي رائع للبروتين، غني بالألياف التي تحسن الهضم وتزيد الشبع.",
    descriptionEn: "Great plant-based protein alternative, rich in fiber that improves digestion and satiety.",
  },
  {
    nameAr: "حمص",
    nameEn: "Chickpeas",
    category: "plant_protein",
    image:
      "https://images.unsplash.com/photo-1515543904379-3d757afe72e2?q=80&w=400&h=400&auto=format&fit=crop",
    price: 12,
    descriptionAr: "مصدر ممتاز للبروتين والألياف، يساعد في تنظيم مستويات السكر في الدم.",
    descriptionEn: "Excellent source of protein and fiber, helps in regulating blood sugar levels.",
  },
  {
    nameAr: "توفو",
    nameEn: "Tofu",
    category: "plant_protein",
    image:
      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&h=400&auto=format&fit=crop",
    price: 30,
    descriptionAr: "بروتين الصويا العضوي، منخفض السعرات الحرارية وخالٍ من الكوليسترول.",
    descriptionEn: "Organic soy protein, low in calories and cholesterol-free.",
  },

  // Complex Carbs
  {
    nameAr: "شوفان",
    nameEn: "Oats",
    category: "complex_carbs",
    image:
      "https://images.unsplash.com/photo-1514733331916-2427b545db95?q=80&w=400&h=400&auto=format&fit=crop",
    price: 15,
    descriptionAr: "كربوهيدرات معقدة توفر طاقة مستدامة طوال اليوم، غنية بالبيتا جلوكان.",
    descriptionEn: "Complex carbohydrates providing sustained energy throughout the day, rich in beta-glucan.",
  },
  {
    nameAr: "بطاطا حلوة",
    nameEn: "Sweet Potato",
    category: "complex_carbs",
    image:
      "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?q=80&w=400&h=400&auto=format&fit=crop",
    price: 10,
    descriptionAr: "غنية بفيتامين A ومضادات الأكسدة، خيار رائع للطاقة قبل التمرين.",
    descriptionEn: "Rich in Vitamin A and antioxidants, a great choice for pre-workout energy.",
  },
  {
    nameAr: "أرز بني",
    nameEn: "Brown Rice",
    category: "complex_carbs",
    image:
      "https://images.unsplash.com/photo-1512058560366-cd2427fb5c5f?q=80&w=400&h=400&auto=format&fit=crop",
    price: 12,
    descriptionAr: "حبوب كاملة تحتوي على فيتامينات B ومعادن أكثر من الأرز الأبيض.",
    descriptionEn: "Whole grains containing more B vitamins and minerals than white rice.",
  },
  {
    nameAr: "كينوا",
    nameEn: "Quinoa",
    category: "complex_carbs",
    image:
      "https://images.unsplash.com/photo-1586201375761-83865001e31c?q=80&w=400&h=400&auto=format&fit=crop",
    price: 25,
    descriptionAr: "بروتين نباتي كامل وكربوهيدرات معقدة في آن واحد، خالية من الجلوتين.",
    descriptionEn: "A complete plant-based protein and complex carb in one, gluten-free.",
  },

  // Simple Carbs
  {
    nameAr: "أرز أبيض",
    nameEn: "White Rice",
    category: "simple_carbs",
    image:
      "https://images.unsplash.com/photo-1516684732162-798a0062be99?q=80&w=400&h=400&auto=format&fit=crop",
    price: 8,
    descriptionAr: "سهل الهضم ويوفر طاقة سريعة للجسم، مثالي بعد التمارين الشاقة.",
    descriptionEn: "Easy to digest and provides quick energy, ideal after strenuous exercise.",
  },
  {
    nameAr: "مكرونة",
    nameEn: "Pasta",
    category: "simple_carbs",
    image:
      "https://images.unsplash.com/photo-1551183053-bf91a1d81141?q=80&w=400&h=400&auto=format&fit=crop",
    price: 10,
    descriptionAr: "مصدر كربوهيدرات سريع التحضير، يفضل استهلاكه باعتدال لضبط السعرات.",
    descriptionEn: "Quick-to-prepare carbohydrate source, best consumed in moderation for calorie control.",
  },
  {
    nameAr: "خبز أبيض",
    nameEn: "White Bread",
    category: "simple_carbs",
    image:
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=400&h=400&auto=format&fit=crop",
    price: 5,
    descriptionAr: "خبز طازج يوفر طاقة فورية، متاح دائماً وسهل التضمين في الوجبات.",
    descriptionEn: "Fresh bread providing immediate energy, always available and easy to include in meals.",
  },

  // Fiber
  {
    nameAr: "بروكلي",
    nameEn: "Broccoli",
    category: "fiber",
    image:
      "https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?q=80&w=400&h=400&auto=format&fit=crop",
    price: 15,
    descriptionAr: "ملك الألياف، غني بفيتامين C و K ويساعد في طرد السموم من الجسم.",
    descriptionEn: "The king of fiber, rich in Vitamins C and K and helps in detoxifying the body.",
  },
  {
    nameAr: "سبانخ",
    nameEn: "Spinach",
    category: "fiber",
    image:
      "https://images.unsplash.com/photo-1576045057995-568f588f82fb?q=80&w=400&h=400&auto=format&fit=crop",
    price: 10,
    descriptionAr: "ورقيات خضراء غنية بالحديد، منخفضة السعرات جداً ومثالية للرجيم.",
    descriptionEn: "Leafy greens rich in iron, very low in calories and ideal for dieting.",
  },
  {
    nameAr: "خرشوف",
    nameEn: "Asparagus",
    category: "fiber",
    image:
      "https://images.unsplash.com/photo-1515471204579-4e58018a4ba3?q=80&w=400&h=400&auto=format&fit=crop",
    price: 30,
    descriptionAr: "غني بمضادات الأكسدة ويدعم صحة الجهاز البولي والهضمي.",
    descriptionEn: "Rich in antioxidants and supports urinary and digestive health.",
  },

  // Healthy Fats
  {
    nameAr: "أفوكادو",
    nameEn: "Avocado",
    category: "healthy_fats",
    image:
      "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?q=80&w=400&h=400&auto=format&fit=crop",
    price: 50,
    descriptionAr: "دهون أحادية غير مشبعة ممتازة، تدعم صحة الجلد وتساعد في امتصاص الفيتامينات.",
    descriptionEn: "Excellent monounsaturated fats, support skin health and help in vitamin absorption.",
  },
  {
    nameAr: "زيت زيتون",
    nameEn: "Olive Oil",
    category: "healthy_fats",
    image:
      "https://images.unsplash.com/photo-1474979266404-7eaacbacf82a?q=80&w=400&h=400&auto=format&fit=crop",
    price: 40,
    descriptionAr: "زيت زيتون بكر ممتاز، مضاد للالتهابات ويحمي الشرايين.",
    descriptionEn: "Extra virgin olive oil, anti-inflammatory and protects arteries.",
  },
  {
    nameAr: "مكسرات",
    nameEn: "Nuts",
    category: "healthy_fats",
    image:
      "https://images.unsplash.com/photo-1511067007398-7e4b90cfa4bc?q=80&w=400&h=400&auto=format&fit=crop",
    price: 60,
    descriptionAr: "مزيج من المكسرات النيئة، غنية بالدهون الصحية والبروتين، وجبة خفيفة مثالية.",
    descriptionEn: "A mix of raw nuts, rich in healthy fats and protein, perfect snack.",
  },
];

const seedData = async () => {
  if (process.env.NODE_ENV === "production") {
    console.error(
      "Refusing to run seed in production. Set NODE_ENV=development or use --force in dev only.",
    );
    process.exit(1);
  }

  const forceDestructive =
    process.argv.includes("--force") || process.env.SEED_FORCE === "true";
  if (!forceDestructive) {
    console.error(
      "Seed will replace foods and coupons. Re-run with --force to confirm.",
    );
    process.exit(1);
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is required");
    process.exit(1);
  }

  await mongoose.connect(uri);

  // Seed Admin
  const adminEmail = process.env.ADMIN_EMAIL || "admin@nutriway.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@123456";
  const adminName = process.env.ADMIN_NAME || "NutriWay Admin";

  const existing = await User.findOne({ email: adminEmail });
  if (existing) {
    if (existing.role !== "admin") {
      existing.role = "admin";
      await existing.save();
      console.log("Updated existing user to admin role");
    } else {
      console.log("Admin user already exists:", adminEmail);
    }
  } else {
    await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: "admin",
      authProvider: "local",
      oauthId: `admin_${Date.now()}`, // Avoid null duplicate key error
      accountStatus: "payment_confirmed",
    });
    console.log("Admin user created:", adminEmail);
  }

  // Seed Foods
  console.log("Seeding foods...");
  await Food.deleteMany({});
  await Food.insertMany(foods);
  console.log(`Seeded ${foods.length} food items`);

  // Seed Coupons
  console.log("Seeding coupons...");
  await Coupon.deleteMany({});
  await Coupon.insertMany(coupons);
  console.log(`Seeded ${coupons.length} coupons`);

  await mongoose.disconnect();
};

seedData().catch((err) => {
  console.error(err);
  process.exit(1);
});
