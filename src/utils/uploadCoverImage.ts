import CryptoJS from "crypto-js";
import { supabase } from "@/utils/supabase";

export const uploadCoverImage = async (file: File): Promise<string> => {
  const buffer = await file.arrayBuffer();
  const wordArray = CryptoJS.lib.WordArray.create(buffer);
  const fileHash = CryptoJS.MD5(wordArray).toString();
  const path = `private/${fileHash}`;
  const { data, error } = await supabase.storage
    .from("cover-image")
    .upload(path, file, { upsert: true });

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error("アップロード先の画像キーを取得できませんでした");
  }

  return data.path;
};
