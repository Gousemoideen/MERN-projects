import mongoose from "mongoose";

const NotesSchema = new mongoose.Schema({
    // The user's schema had 'task', let's add 'title' to match the frontend
    title: { type: String, required: true },
    content: { type: String, required: true },
    // Link to the user who created the note
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

export const Notes = mongoose.model("Notes", NotesSchema);