const location = {
  search:
    "?uid=4315&token=2d9b2568-378f-4a44-952c-f8b9efe47994&institutionCode=NJFS&patnum=15887&loginCode=hwz&tpl_type=1",
};

const p = new URLSearchParams(location.search);

const org = p.get("institutionCode");
const patient_id = p.get("patnum");
const loginCode = p.get("loginCode");
const his_token = p.get("token");

const is_old_thumb =
  org === "CSBR" || org === "NJFS" || org === "HEBFS" || org === "HEBTJ";

const is_nj_server =
  org === "NJFS" ||
  org === "QDBDF" ||
  org === "WXKY" ||
  org === "XZZY" ||
  org === "YTBDF";

let base = "http://file.njbsbdf.com:10011";
if (is_nj_server) {
  base = "http://njfs.njbsbdf.com:10011";
}

function getFullUrl(url: string) {
  return `${base}/${org}${encodeURI(url)}?loginCode=${loginCode}&token=${his_token}`;
}

export async function getFolders() {
  try {
    const resp = await fetch(
      `${base}/api/ImageFolder/GetFolders?patientId=${patient_id}&org=${org}`,
    );
    if (!resp.ok) {
      throw new Error("获取图片文件夹失败");
    }
    return (await resp.json()) as {
      dirName: string;
      path: string;
      childItem: null;
      fileCount: number;
    }[];
  } catch {
    return [];
  }
}

export async function getImages(folder: string) {
  try {
    const url = getFullUrl(`/imageView/${patient_id}/${folder}`);
    const resp = await fetch(url);
    if (!resp.ok) {
      throw new Error("获取图片失败");
    }
    const res = (await resp.json()) as {
      files: {
        fileName: string;
        path: string;
        imagePath: string;
        isDirectory: boolean;
      }[];
    };

    if (!res) {
      return [];
    }

    const r = res.files
      .filter((x) => !x.isDirectory)
      .map((x) => ({
        name: x.fileName,
        image: getFullUrl(`/imageDownload/${x.imagePath}`),
        thumb: is_old_thumb
          ? getFullUrl(`/imageDownload/${x.path}`)
          : getFullUrl(`/imageThumb/${x.imagePath}`),
      }));
    return r;
  } catch {
    return [];
  }
}

export async function createFolder(folder: string) {
  const url = getFullUrl(`/imageCreateFolder/${patient_id}/${folder}`);
  const resp = await fetch(url, { method: "POST" });
  if (!resp.ok) {
    throw new Error("创建文件夹失败");
  }
}

export async function uploadImage(folder: string, file: Blob) {
  const formData = new FormData();
  formData.append("file", file);

  const url = getFullUrl(`/imageUpload/${patient_id}/${folder}`);
  const resp = await fetch(url, { method: "POST", body: formData });
  if (!resp.ok) {
    throw new Error("上传图片失败");
  }
}

export async function deleteImage(path: string) {
  const url = getFullUrl(`/imageDelete/${path}`);
  const resp = await fetch(url, { method: "DELETE" });
  if (!resp.ok) {
    throw new Error("删除文件失败");
  }
}
