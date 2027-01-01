import PropTypes from "prop-types";
import React from "react";
import IconButton from "@material-ui/core/IconButton";
import Link from "@material-ui/core/Link";
import Tooltip from "@material-ui/core/Tooltip";
import { IconExternalLink } from "@tabler/icons-react";
import { layout } from "../styles/shore-tokens";

// Opens a contact's record in Shore, in a new tab. Renders nothing without a
// url: the server sends one (CampaignContact.shoreUrl) only to
// supervolunteers and up, for contacts that came from Shore.
//
// An icon button by default; a text link with showLabel.
const ShoreRecordLink = ({ url, name, showLabel, size, className, style }) => {
  if (!url) {
    return null;
  }
  const linkProps = {
    href: url,
    target: "_blank",
    rel: "noopener noreferrer",
    className,
    style
  };
  const icon = <IconExternalLink size={size} stroke={layout.iconStroke} />;
  if (showLabel) {
    return (
      <Link
        {...linkProps}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          ...style
        }}
      >
        Open in Shore {icon}
      </Link>
    );
  }
  return (
    <Tooltip title="Open in Shore">
      <IconButton
        component="a"
        size="small"
        color="primary"
        {...linkProps}
        aria-label={name ? `Open ${name} in Shore` : "Open in Shore"}
      >
        {icon}
      </IconButton>
    </Tooltip>
  );
};

ShoreRecordLink.propTypes = {
  url: PropTypes.string,
  name: PropTypes.string,
  showLabel: PropTypes.bool,
  size: PropTypes.number,
  className: PropTypes.string,
  style: PropTypes.object
};

ShoreRecordLink.defaultProps = { size: 16 };

export default ShoreRecordLink;
