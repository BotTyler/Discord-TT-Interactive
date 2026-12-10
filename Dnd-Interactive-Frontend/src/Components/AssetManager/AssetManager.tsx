import { useEffect, useState } from "react";
import { Button, Card, Col, Image, Row, Spinner } from "react-bootstrap";
import { Trash } from "react-bootstrap-icons";
import { useAuthenticatedContext } from "../../ContextProvider/useAuthenticatedContext";
import { useMessageContext } from "../../ContextProvider/Messages/MessageContextProvider";
import { TOAST_LEVEL } from "../../ContextProvider/Messages/Toast";

export default function AssetManager() {
  const authContext = useAuthenticatedContext() ?? null;
  const toastContext = useMessageContext() ?? null;
  const [imgList, setImgList] = useState<{ name: string, path: string }[] | null>(null);

  useEffect(() => {
    if (authContext.room === null) return;
    const handleImageListResponse = (val: any) => {
      setImgList(val.map((obj: { name: string, path: string }): { name: string, path: string } => {
        return { name: obj.name, path: obj.path };
      }));

    }
    const imageListResponseListener = authContext.room.onMessage("getImageListResult", handleImageListResponse);

    authContext.room.send("getImageList");

    return () => {
      imageListResponseListener();
    }
  }, []);

  const handleDeleteCallback = async (path: string, index: number): Promise<void> => {
    // Make a call to the express endpoint to requrest a delete for this specific resource.
    if (authContext === null || authContext.client === null) return;
    if (toastContext === null) return;
    const response: boolean = await authContext.client.http
      .delete(`/deleteItem/images`, {
        body: {
          image_location: path
        },
      }).then((value) => {
        if (value.status === 200) {
          return true;
        } else {
          throw new Error("Response was not successful.");
        }
      }).then(() => {
        setImgList((prev) => {
          if (prev === null) return null;
          return prev.filter((_item: { name: string, path: string }, idx) => {
            return idx !== index;
          });

        });
        return true;
      })
      .catch((e) => {
        console.error(e);
        return false;
      });

    if (response === null) {
      toastContext.addToast("[ERROR]", "Failed to Delete image", TOAST_LEVEL.ERROR);
    } else {
      toastContext.addToast("[SUCCESS]", "Image Deleted!!", TOAST_LEVEL.SUCCES);
    }
  }

  return (
    <div className="w-100 h-100 overflow-auto p-2">
      {!imgList ? (
        <div className="d-flex justify-content-center align-items-center h-100">
          <Spinner animation="border" size="sm" className="me-2" />
          <span className="text-muted">Loading images…</span>
        </div>
      ) : imgList.length === 0 ? (
        <p className="text-muted text-center mt-4">No images yet.</p>
      ) : (
        <Row xs={2} md={4} className="g-3 m-0">
          {imgList.map((img: { name: string; path: string }, idx: number) => (
            <Col key={img.path}>
              <Card className="h-100 overflow-hidden">
                <div className="ratio ratio-1x1 position-relative bg-light">

                  <Image
                    src={`/colyseus/getImage/${img.path}`}
                    alt={img.name}
                    loading="lazy"
                    className="w-100 h-100"
                    style={{ objectFit: "cover" }}
                  />
                </div>

                <div className="position-absolute top-0 end-0 m-1 d-flex gap-1">
                  {/* <Button */}
                  {/*   size="sm" */}
                  {/*   variant="light" */}
                  {/*   className="border p-1 lh-1" */}
                  {/*   aria-label={`Rename ${img.name}`} */}
                  {/*   onClick={() => handleRenameCallback(img.name, img.path)} */}
                  {/* > */}
                  {/*   <PencilSquare size={14} /> */}
                  {/* </Button> */}
                  <Button
                    size="sm"
                    variant="light"
                    className="border p-1 lh-1 text-danger"
                    aria-label={`Delete ${img.name}`}
                    onClick={() => handleDeleteCallback(img.path, idx)}
                  >
                    <Trash size={15} />
                  </Button>
                </div>

                <Card.Body className="p-2">
                  <Card.Text
                    className="small text-truncate mb-0"
                    title={img.name}
                  >
                    {img.name}
                  </Card.Text>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </div>
  )
}
