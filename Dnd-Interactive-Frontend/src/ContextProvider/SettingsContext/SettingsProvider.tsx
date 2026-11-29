import { createContext, forwardRef, useContext, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Modal, ModalBody, ModalHeader, Nav, NavItem, NavLink, TabContainer, TabContent, TabPane } from "react-bootstrap";
import AssetManager from "../../Components/AssetManager/AssetManager";

export interface SettingsProviderInterface {
  getQueue: () => string[];
  getCurrentIndex: () => number;
}

const SettingsContext = createContext<SettingsProviderInterface>({
  getQueue: (): string[] => {
    return [];
  },
  getCurrentIndex: (): number => {
    return 0;
  },
});

export function useSettings() {
  return useContext(SettingsContext);
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const settingsRef = useRef<any>(null);
  const [settingsRefReady, setSettingsRefReady] = useState<boolean>(false);
  const [embeddedRefReady, setEmbeddedRefReady] = useState<boolean>(false);

  const getQueue = () => {
    if (!settingsRefReady) {
      console.warn("This was accessed before the ref was ready! >:(");
      return [];
    }
    return settingsRef.current.getQueue();
  };

  const getCurrentIndex = () => {
    if (!settingsRef) {
      console.warn("This method was accessed before the ref was ready! >:(");
      return 0;
    }
    return settingsRef.current.getCurrentIndex();
  };

  const handleEmbeddedRefReady = (status: boolean) => {
    setEmbeddedRefReady(status);
  }

  useEffect(() => {
    setSettingsRefReady(settingsRef.current != null);
  }, [settingsRef, settingsRef.current]);

  return (
    <SettingsContext.Provider
      value={{
        getQueue: getQueue,
        getCurrentIndex: getCurrentIndex,
      }}
    >
      <SettingsContainer embeddedRefReadyCallback={handleEmbeddedRefReady} ref={settingsRef} />
      {settingsRefReady && embeddedRefReady ? children : <p>Audio Loading</p>}
    </SettingsContext.Provider>
  );
}


const SettingsContainer = forwardRef(function SettingsContainer({ embeddedRefReadyCallback }: { embeddedRefReadyCallback: (status: boolean) => void }, ref: any) {
  const [showSettingsPanel, setShowSettingsPanel] = useState<boolean>(false);

  useImperativeHandle(ref, () => ({

  }));
  useEffect(() => {
    // NOTE: INCLUDE ANY REFS THAT NEED TO BE WAITED FOR HERE.
    // MAKE SURE TO INCLUDE THEM IN THE DEPS ARRAY.
    embeddedRefReadyCallback(true);
  }, []);

  const handleShow = (): void => {
    setShowSettingsPanel(true);
  }

  const handleClose = (): void => {
    setShowSettingsPanel(false);
  }

  return (<div className="position-relative">
    <div
      className="position-absolute text-center rounded-circle"
      style={{ top: "25px", right: "25px", width: "50px", height: "50px", border: "3px solid #131313", background: "#4a4a4a", color: "white", zIndex: "1000" }}
    >
      <i style={{ fontSize: "30px" }} className="bi bi-gear-wide-connected"
        onClick={() => {
          handleShow();
        }}
      />
    </div>

    <Modal
      show={showSettingsPanel}
      onHide={handleClose}
      dialogClassName="mh-75"
      scrollable
    >
      <TabContainer defaultActiveKey="Assets" id="Settings-Tab-Container">
        <ModalHeader
          className="p-0 pt-3"
        >
          <Nav variant="tabs" className="px-3 flex-grow-1 border-bottom-0" fill>
            <NavItem>
              <NavLink eventKey="Assets">Assets</NavLink>
            </NavItem>
            <NavItem>
              <NavLink eventKey="Roller">Dice Roller</NavLink>
            </NavItem>
            <NavItem>
              <NavLink eventKey="Item 2">update 2</NavLink>
            </NavItem>
          </Nav>
        </ModalHeader>
        <ModalBody>
          <TabContent>
            <TabPane eventKey="Assets">
              <AssetManager />
            </TabPane>
            <TabPane eventKey="Roller">Dice Roller</TabPane>
            <TabPane eventKey="Item 2">Item 2 test update</TabPane>
          </TabContent>
        </ModalBody>
      </TabContainer>
    </Modal>
  </div>)
});
