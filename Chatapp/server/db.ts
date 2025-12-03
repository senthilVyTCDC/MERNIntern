import mongoose from "mongoose";

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  throw new Error("MONGO_URI environment variable is not defined");
}

export async function connectDB(): Promise<void> {
  try {
    const maskedUri = MONGO_URI.replace(/:([^:@]+)@/, ':****@');
    console.log("Attempting to connect to MongoDB:", maskedUri);
    
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
    console.log("MongoDB Atlas connected successfully");
  } catch (error: any) {
    console.error("MongoDB connection error:", error.message);
    console.error("Please verify your MONGO_URI connection string is correct");
    process.exit(1);
  }
}

mongoose.connection.on("disconnected", () => {
  console.log("MongoDB disconnected");
});

mongoose.connection.on("error", (err) => {
  console.error("MongoDB error:", err);
});
